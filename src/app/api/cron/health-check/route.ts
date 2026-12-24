import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCronAuthorized } from "@/lib/server/cron-auth";

// Retention window for both instrumentation tables -- bounds their growth
// without a separate prune cron, since this one already runs every 5 min.
const RETENTION_DAYS = 35;

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const start = Date.now();

  let ok: boolean;
  let error: string | null = null;
  try {
    // A cheap, real DB round-trip -- this is what "up" means here (no
    // external monitor exists in this stack, see the migration comment).
    const { error: queryError } = await admin.from("profiles").select("id").limit(1);
    if (queryError) throw new Error(queryError.message);
    ok = true;
  } catch (err) {
    ok = false;
    error = err instanceof Error ? err.message : "Health check query failed";
  }

  const latencyMs = Date.now() - start;
  await admin.from("health_checks").insert({ ok, latency_ms: latencyMs, error });

  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await Promise.all([
    admin.from("health_checks").delete().lt("created_at", cutoff),
    admin.from("api_request_log").delete().lt("created_at", cutoff),
  ]);

  return NextResponse.json({ ok, latencyMs });
}

// Vercel Cron invokes scheduled routes with GET (see vercel.json); POST stays
// for manual runs with `Authorization: Bearer $CRON_SECRET`. This route used
// to export POST only, so every scheduled run was rejected with a 405.
export const GET = POST;
