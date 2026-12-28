import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminEmail } from "@/lib/server/admin";
import { SIGNED_IN_HINT, SIGNED_IN_HINT_MAX_AGE, signedInHintDomain } from "@/lib/signed-in-hint";
import { hasActiveSubscription } from "@/lib/subscription-status";

// Every /app /admin /checkout /oauth /login /signup request blocks on this
// file's Supabase calls before anything can render. Without a cap, a slow
// or hung Supabase response (not just an outage -- those already reject
// fast) turns into a navigation that "just stays loading" with no upper
// bound. Timing out and falling back to "no user"/"no profile" bounds the
// worst case instead of leaving the visitor staring at a blank tab.
const SUPABASE_CALL_TIMEOUT_MS = 4000;

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

// The app (dashboard, admin, auth, checkout, oauth) only lives on
// app.<ROOT_DOMAIN> -- the root domain is the marketing site. Keeping the
// two on separate hosts means a session cookie is never scoped to the
// wrong one (cookies here are host-only; see src/lib/supabase).
const ROOT_DOMAIN = "verlab.io";

// Paths that must stay exactly where they are on app.<ROOT_DOMAIN> instead
// of being treated as a dashboard page -- either real top-level routes
// (auth, admin, checkout, the API) or marketing pages that still need to
// render if someone hits them directly on this host. Everything else is
// rewritten to /app/... below, so the dashboard lives at the bare
// subdomain root (app.verlab.io/library) instead of needing an /app
// prefix in every URL (app.verlab.io/app/library) -- matches how
// app.<product>.com products are normally laid out.
const APP_HOST_PASSTHROUGH_PREFIXES = [
  "/api",
  "/admin",
  "/auth",
  "/checkout",
  // Paddle's default payment link (src/app/pay). Public: no auth check below,
  // since customers arrive from Paddle emails, possibly signed out.
  "/pay",
  "/oauth",
  "/login",
  "/signup",
  "/update-password",
  "/legal",
  "/contact",
  "/pricing",
  "/affiliates",
  "/script-bending",
  "/blog",
  "/dev-preview-script-modal",
  "/.well-known",
];

// Paths that belong to "the app" and must never render on the marketing
// root domain -- redirected across to app.verlab.io instead.
const APP_ONLY_PREFIXES = ["/admin", "/checkout", "/pay", "/oauth", "/login", "/signup", "/update-password", "/app"];

function matchesPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

// Strips an old-style /app prefix down to the clean path it now redirects
// to ("/app" -> "/", "/app/library" -> "/library"). Every dashboard link in
// the app itself already points at the clean form (see src/lib/constants.ts
// and friends) -- this only exists to normalize stale bookmarks/links from
// before the clean-URL rewrite, since usePathname() on the client reflects
// whatever the browser actually navigated to. Without this, landing on
// app.verlab.io/app/mcp directly would render the right page but leave
// every client-side `pathname === "/mcp"` check unmatched (wrong active
// nav item, wrong background, wrong page heading).
function stripAppPrefix(pathname: string) {
  return pathname === "/app" ? "/" : pathname.slice("/app".length);
}

// `next dev` has no real DNS for app.<ROOT_DOMAIN>, but app.localhost (and
// any other *.localhost) resolves to 127.0.0.1 out of the box per RFC 6761
// -- no /etc/hosts entry needed -- so it stands in for the app subdomain
// during local dev and gets the exact same host split production does.
// Gated on NODE_ENV so a spoofed Host header can never reach this in
// production; `next build`/`next start` (what preview and production
// deploys both run) always set NODE_ENV=production, matching the APP_URL
// branch in src/lib/constants.ts.
const isDev = process.env.NODE_ENV !== "production";
const DEV_APP_HOST = "app.localhost";

export async function proxy(request: NextRequest) {
  const rawPathname = request.nextUrl.pathname;
  // request.nextUrl.hostname doesn't reliably reflect the incoming Host
  // header under `next dev` -- it's read off the request's actual Host
  // header instead, with the port (if any) stripped the same way
  // nextUrl.hostname would.
  const currentHost = (request.headers.get("host") ?? "").split(":")[0];
  const appHost = isDev ? DEV_APP_HOST : `app.${ROOT_DOMAIN}`;
  const isAppHost = currentHost === appHost;
  const isRootDomain =
    currentHost === ROOT_DOMAIN || currentHost === `www.${ROOT_DOMAIN}` || (isDev && currentHost === "localhost");
  const isOldStyleAppPath = rawPathname === "/app" || rawPathname.startsWith("/app/");

  // Only the app-host/root-domain pairs above get split -- a Vercel preview
  // URL (no app.* DNS entry, and not "localhost" either) falls through to
  // the pre-split behavior below, unchanged.
  if (isRootDomain && matchesPrefix(rawPathname, APP_ONLY_PREFIXES)) {
    const url = request.nextUrl.clone();
    url.hostname = appHost;
    // Land in one hop on the clean URL instead of redirecting again
    // immediately after crossing hosts.
    if (isOldStyleAppPath) url.pathname = stripAppPrefix(rawPathname);
    return NextResponse.redirect(url, 308);
  }

  // A stale app.verlab.io/app/... link -- normalize to the clean form so
  // every client-side pathname check downstream sees the same URL a fresh
  // clean-URL visit would have produced.
  if (isAppHost && isOldStyleAppPath) {
    const url = request.nextUrl.clone();
    url.pathname = stripAppPrefix(rawPathname);
    return NextResponse.redirect(url, 308);
  }

  // A dot means a static file (favicon.ico, logo.png, ...) -- never a
  // dashboard route, so it's always left alone regardless of host.
  const isStaticFile = rawPathname.includes(".");
  const needsCleanRewrite = isAppHost && !isStaticFile && !matchesPrefix(rawPathname, APP_HOST_PASSTHROUGH_PREFIXES);
  const pathname = needsCleanRewrite ? (rawPathname === "/" ? "/app" : `/app${rawPathname}`) : rawPathname;
  const rewriteUrl = needsCleanRewrite ? (() => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    return url;
  })() : null;

  // Everything below is the actual auth/paywall gate, and it's the only
  // part of this file that talks to Supabase -- skip it entirely (no
  // network round trip) for marketing pages, static assets, /api, /auth,
  // etc., on every host, exactly like the narrower matcher this file used
  // to have before the subdomain split needed a broader one to catch
  // clean dashboard URLs.
  // Segment-matched, not prefix-matched: a bare startsWith("/admin") also
  // swallows sibling paths like /admin-logo.png, bouncing a public static
  // asset to /login. That breaks <Image> in particular, because the image
  // optimizer refetches the source server-side with no session cookie and
  // reports the 307 as "not a valid image".
  const needsAuthCheck =
    matchesPrefix(pathname, ["/app", "/admin", "/checkout", "/oauth"]) ||
    pathname === "/login" ||
    pathname === "/signup";

  if (!needsAuthCheck) {
    return rewriteUrl ? NextResponse.rewrite(rewriteUrl) : NextResponse.next();
  }

  const requestHeaders = new Headers(request.headers);
  // Only this file may set these: never take them from the visitor.
  for (const name of ["x-is-admin", "x-paywalled", "x-never-paid"]) requestHeaders.delete(name);
  let pendingCookies: { name: string; value: string; options?: CookieOptions }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          pendingCookies = cookiesToSet;
        },
      },
    }
  );

  const mayNeedProfile = pathname.startsWith("/app") && !pathname.startsWith("/app/settings");

  // getSession() decodes the session cookie locally -- no network round trip
  // -- so it can hand us the user id in time to kick the profile lookup off
  // *alongside* getUser()'s network call to the Auth server, instead of
  // waiting for that call to land first. This used to be two sequential
  // round trips on every single /app navigation (the RSC fetch behind every
  // tool click included), which is what made navigating feel like it hung.
  // The profile row is only ever trusted below once getUser() has confirmed
  // the same id, and the query itself stays RLS-scoped to the caller, so a
  // stale/forged cookie can't leak someone else's profile by racing ahead.
  const sessionUserId = mayNeedProfile ? (await supabase.auth.getSession()).data.session?.user.id ?? null : null;

  // A transient network blip talking to Supabase (DNS hiccup, brief outage)
  // must not take the whole app down -- this runs on every /app/admin/
  // checkout/oauth/login/signup request, so an uncaught throw here hangs
  // every navigation until it clears. Treat a failed lookup as "no user";
  // the existing !user branches below already redirect to /login, which is
  // the same safe outcome a real logged-out visitor gets.
  const [userSettled, profileSettled] = await Promise.allSettled([
    withTimeout(supabase.auth.getUser(), SUPABASE_CALL_TIMEOUT_MS),
    sessionUserId
      ? withTimeout(
          supabase
            .from("profiles")
            .select("subscription_status, subscription_current_period_end")
            .eq("id", sessionUserId)
            .single(),
          SUPABASE_CALL_TIMEOUT_MS
        )
      : Promise.resolve(null),
  ]);

  const user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"] =
    userSettled.status === "fulfilled" ? userSettled.value.data.user : null;

  // Keeps the marketing site's header in step (see signed-in-hint.ts). A
  // lookup that failed says nothing about the account, so the note is only
  // taken away when the visitor is known to be signed out.
  const authError = userSettled.status === "fulfilled" ? userSettled.value.error : null;
  const knownSignedOut =
    userSettled.status === "fulfilled" &&
    !user &&
    (!authError || authError.name === "AuthSessionMissingError" || [400, 401, 403].includes(authError.status ?? 0));
  const hasHint = request.cookies.get(SIGNED_IN_HINT)?.value === "1";

  // Single place responses get built, so a refreshed session's cookies (set
  // via the Supabase client above) always ride along -- including on
  // redirects, which the previous per-branch NextResponse.redirect() calls
  // would otherwise drop.
  function buildResponse(redirectTo?: URL) {
    const res = redirectTo
      ? NextResponse.redirect(redirectTo)
      : rewriteUrl
        ? NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } })
        : NextResponse.next({ request: { headers: requestHeaders } });
    pendingCookies.forEach(({ name, value, options }) => res.cookies.set(name, value, options ?? {}));
    if ((user && !hasHint) || (knownSignedOut && hasHint)) {
      res.cookies.set(SIGNED_IN_HINT, user ? "1" : "", {
        domain: signedInHintDomain(currentHost),
        path: "/",
        maxAge: user ? SIGNED_IN_HINT_MAX_AGE : 0,
        sameSite: "lax",
        secure: !isDev,
      });
    }
    return res;
  }

  if (pathname.startsWith("/checkout") && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", rawPathname + request.nextUrl.search);
    return buildResponse(loginUrl);
  }

  // The OAuth consent screen (MCP connector auth) just needs a logged-in
  // user -- no subscription/paywall check, same carve-out as /app/settings.
  if (pathname.startsWith("/oauth") && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", rawPathname + request.nextUrl.search);
    return buildResponse(loginUrl);
  }

  if (pathname.startsWith("/app")) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      // rawPathname, not the /app-prefixed pathname used for the checks
      // below -- next is handed straight to router.push() after login, so
      // using the clean URL the visitor actually requested keeps the
      // address bar clean post-login too (e.g. "/library", not
      // "/app/library").
      loginUrl.searchParams.set("next", rawPathname);
      return buildResponse(loginUrl);
    }

    const userIsAdmin = isAdminEmail(user.email);

    // Lets the dashboard layout render an Admin link without shipping the
    // allowlist itself to the client -- the /admin gate below (and each
    // admin API route) is still the actual enforcement.
    if (userIsAdmin) {
      requestHeaders.set("x-is-admin", "1");
    }

    // Not checked for /app/settings -- a lapsed/past-grace subscriber still
    // needs to reach Subscription/Payment Method to fix their card or resume
    // (see billing/portal route) or view Credit History. None of the actual
    // paid tools live under /app/settings.
    if (!userIsAdmin && !pathname.startsWith("/app/settings")) {
      // The profile row was already fetched above, in parallel with
      // getUser(), keyed off the session cookie's (unverified) id. Only
      // trust it if that id actually matches the now-verified user AND the
      // fetch itself actually succeeded -- profileFetchFailed covers a
      // timed-out/errored Supabase call, an id mismatch, or a query that
      // came back with an error. It's checked again below, right before the
      // paywall header gets set: a transient hiccup must fail OPEN (render
      // the real dashboard) rather than toward the paywall -- accidentally
      // paywalling someone who's still paying is worse than a lapsed
      // subscriber briefly seeing tools they shouldn't.
      const profileFetchFailed =
        sessionUserId !== user.id ||
        profileSettled.status !== "fulfilled" ||
        !profileSettled.value ||
        !!profileSettled.value.error;

      const profile: { subscription_status: string | null; subscription_current_period_end: string | null } | null =
        !profileFetchFailed && profileSettled.status === "fulfilled" && profileSettled.value
          ? profileSettled.value.data
          : null;

      // Paid-only: an active plan is the one thing that unlocks the tools.
      // A credit balance on its own (a promo code, an admin grant, credits
      // left after a plan lapsed) no longer does -- the credits stay in the
      // balance until the account has a plan again. Tool API routes and MCP
      // enforce the same rule (requirePaidPlan / hasPaidAccess in
      // src/lib/server/subscription.ts), since this gate only covers pages.
      const userHasActiveSubscription = hasActiveSubscription(profile);

      // No redirect: Home and Tools (app/(open)) stay open, and a tool page renders
      // with the main content area swapped for an inline pricing view (see
      // app/(protected)/layout.tsx / PaywallPricing.tsx) instead of bouncing
      // straight to /pricing. This header is how that server-rendered layout
      // finds out, since middleware and the layout run in separate contexts.
      //
      // Gated on !profileFetchFailed -- see the comment above profile's
      // declaration. Without it, hasActiveSubscription is false whenever the
      // fetch failed (profile is null), which paywalls a
      // paying subscriber on every Supabase hiccup instead of leaving them
      // alone.
      if (!profileFetchFailed && !userHasActiveSubscription) {
        requestHeaders.set("x-paywalled", "1");

        // subscription_status is only ever written by a subscription
        // webhook, so null means this account has never had a subscription
        // of any status -- drives PaywallModal's "never paid" copy vs. the
        // "come back" copy for a lapsed subscriber.
        if (!profile?.subscription_status) {
          requestHeaders.set("x-never-paid", "1");
        }
      }
    }
  }

  if (matchesPrefix(pathname, ["/admin"])) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", rawPathname);
      return buildResponse(loginUrl);
    }
    if (!isAdminEmail(user.email)) {
      return buildResponse(new URL("/", request.url));
    }
  }

  if ((pathname === "/login" || pathname === "/signup") && user) {
    return buildResponse(new URL("/", request.url));
  }

  return buildResponse();
}

export const config = {
  // Broad on purpose -- app.verlab.io needs every path checked so a clean
  // dashboard URL (e.g. /library) can be rewritten to /app/library.
  // _next internals and favicon are the only blanket exclusions; the cheap
  // needsAuthCheck bailout above keeps everything else (marketing pages,
  // static files, /api, /auth) from paying for the Supabase round trip.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
