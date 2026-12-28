import type { PostHog } from "posthog-js";

// PostHog weighs more than the rest of a page's own script, so it comes after
// the page: loaded, then quiet. What happens before that waits in line.

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
let loading: Promise<PostHog | null> | null = null;

function pageIsQuiet() {
  return new Promise<void>((done) => {
    const rest = () => (window.requestIdleCallback ? window.requestIdleCallback(() => done(), { timeout: 4000 }) : setTimeout(done, 1500));
    if (document.readyState === "complete") rest();
    else window.addEventListener("load", rest, { once: true });
  });
}

async function load(): Promise<PostHog | null> {
  const { default: posthog } = await import("posthog-js");
  posthog.init(key!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
    ui_host: "https://us.posthog.com",
    // We fire $pageview ourselves from PostHogPageView (App Router
    // navigations don't trigger the full page loads posthog-js's
    // autocapture listens for).
    capture_pageview: false,
    // Only start a billed person profile once someone is identified
    // (post-signup) -- anonymous marketing-site traffic still shows up in
    // event/session data, just without per-person profile cost.
    person_profiles: "identified_only",
    // Error tracking: uncaught errors and unhandled promise rejections in the
    // browser land in PostHog -> Error tracking. Production only, so local
    // dev noise doesn't fill it. Crashes React catches are reported from
    // app/global-error.tsx; server errors from src/instrumentation.ts.
    capture_exceptions: process.env.NODE_ENV === "production",
  });
  return posthog;
}

/** PostHog once the page is quiet, or null where there is no key (local, previews)
 * or it could not be fetched. `now` skips the wait. */
export function analytics({ now = false } = {}): Promise<PostHog | null> {
  if (typeof window === "undefined" || !key) return Promise.resolve(null);
  if (now) return (loading ??= load().catch(() => null));
  return pageIsQuiet().then(() => (loading ??= load().catch(() => null)));
}

/** Records an event with the time it happened, even if PostHog is still on its way. */
export function capture(event: string, properties?: Record<string, unknown>, options?: { now?: boolean }) {
  const timestamp = new Date();
  void analytics(options).then((posthog) => posthog?.capture(event, properties, { timestamp }));
}
