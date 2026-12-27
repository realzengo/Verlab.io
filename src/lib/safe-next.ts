/**
 * Where to send someone after signing in. `next` comes from the address bar,
 * so only a path on this site is accepted: "@evil.com", "//evil.com",
 * "https://evil.com" and "javascript:" links all fall back to the app.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/app"): string {
  if (!next || !next.startsWith("/")) return fallback;
  const base = "https://verlab.invalid";
  try {
    const url = new URL(next, base);
    return url.origin === base && !url.pathname.startsWith("//") ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}
