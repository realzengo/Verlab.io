import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { SIGNED_IN_HINT, signedInHintDomain } from "@/lib/signed-in-hint";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://testref.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
(process.env as Record<string, string>).NODE_ENV = "production";
// Loaded after the lines above: the proxy reads NODE_ENV once, as it loads.
const { proxy } = await import("@/proxy");

const user = { id: "u1", aud: "authenticated", email: "someone@example.com" };
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const expires_at = Math.floor(Date.now() / 1000) + 3600;
const access_token = `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: "u1", exp: expires_at })}.c2ln`;
const SESSION = `sb-testref-auth-token=base64-${part({ access_token, refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at, user })}`;

/** One visit to the app's home, with the account service answering `auth`. */
async function visit(cookies: string[], auth: () => Response) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) =>
    String(input instanceof Request ? input.url : input).includes("/auth/v1/") ? auth() : Response.json({ subscription_status: null, subscription_current_period_end: null })) as typeof fetch;
  try {
    const res = await proxy(new NextRequest("https://app.verlab.io/", { headers: { host: "app.verlab.io", cookie: cookies.join("; ") } }));
    return { hint: res.headers.getSetCookie().find((c) => c.startsWith(`${SIGNED_IN_HINT}=`)), to: res.headers.get("location") };
  } finally {
    globalThis.fetch = realFetch;
  }
}

const HINT = `${SIGNED_IN_HINT}=1`;
const ok = () => Response.json(user);
const refused = () => Response.json({ code: 401, msg: "invalid JWT" }, { status: 401 });

test("a signed-in visit tells verlab.io, once", async () => {
  const { hint, to } = await visit([SESSION], ok);
  assert.equal(to, null);
  assert.match(hint ?? "", /^verlab_signed_in=1;/);
  assert.match(hint ?? "", /Domain=\.?verlab\.io/i);
  assert.match(hint ?? "", /Secure/i);
  assert.equal((await visit([SESSION, HINT], ok)).hint, undefined);
});

test("signing out takes the note away", async () => {
  for (const [cookies, auth] of [[[HINT], ok], [[SESSION, HINT], refused]] as const) {
    const { hint, to } = await visit([...cookies], auth);
    assert.match(to ?? "", /\/login/);
    assert.match(hint ?? "", /^verlab_signed_in=;.*Max-Age=0/i);
  }
  assert.equal((await visit([], ok)).hint, undefined);
});

test("an account service that is down changes nothing", async () => {
  assert.equal((await visit([SESSION, HINT], () => { throw new TypeError("fetch failed"); })).hint, undefined);
});

test("only verlab.io hosts share the note", () => {
  assert.equal(signedInHintDomain("app.verlab.io"), ".verlab.io");
  assert.equal(signedInHintDomain("evilverlab.io"), undefined);
  assert.equal(signedInHintDomain("app.localhost"), undefined);
});
