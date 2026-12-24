import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { registerClient } from "@/lib/server/oauth/clients";

interface RegisterRequestBody {
  client_name?: string;
  redirect_uris?: string[];
}

const MAX_REDIRECT_URIS = 10;
const MAX_URI_LENGTH = 2048;
const MAX_CLIENT_NAME_LENGTH = 100;
const UNSAFE_SCHEMES = new Set(["javascript:", "data:", "vbscript:", "file:", "blob:", "about:"]);
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** https, http on this machine (desktop apps), or an app's own scheme (cursor://...). */
function isAllowedRedirectUri(value: unknown): value is string {
  if (typeof value !== "string" || value.length > MAX_URI_LENGTH) return false;
  try {
    const url = new URL(value);
    if (url.protocol === "http:") return LOOPBACK_HOSTS.has(url.hostname);
    return !UNSAFE_SCHEMES.has(url.protocol);
  } catch {
    return false;
  }
}

// OAuth 2.0 Dynamic Client Registration (RFC 7591). Public client only (no
// client_secret) -- Claude/ChatGPT register themselves with no prior
// server-specific credential, and PKCE (see oauth/codes.ts) covers what a
// confidential client's secret would otherwise provide.
export async function POST(request: Request): Promise<NextResponse> {
  // Open by design (clients register themselves), so cap how fast one address
  // can fill the table. High, because assistants register many people from the
  // same servers.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!(await checkRateLimit(`oauth-register:${ip}`, 200, 600))) {
    return NextResponse.json({ error: "temporarily_unavailable" }, { status: 429 });
  }

  let body: RegisterRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_client_metadata" }, { status: 400 });
  }

  const redirectUris = body.redirect_uris;
  if (!Array.isArray(redirectUris) || redirectUris.length === 0 || redirectUris.length > MAX_REDIRECT_URIS || !redirectUris.every(isAllowedRedirectUri)) {
    return NextResponse.json(
      { error: "invalid_redirect_uri", error_description: "redirect_uris must be 1 to 10 https, loopback http, or app-scheme URIs" },
      { status: 400 }
    );
  }

  const client = await registerClient({
    clientName: typeof body.client_name === "string" ? body.client_name.trim().slice(0, MAX_CLIENT_NAME_LENGTH) || undefined : undefined,
    redirectUris,
  });

  return NextResponse.json({
    client_id: client.clientId,
    client_name: client.clientName,
    redirect_uris: client.redirectUris,
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
  });
}
