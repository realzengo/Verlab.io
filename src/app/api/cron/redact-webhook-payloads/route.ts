import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Same rationale as niches/refresh and trending-videos/refresh -- Vercel
// Cron requests carry x-vercel-cron automatically; the bearer fallback lets
// this be triggered manually (local testing, a different scheduler).
function isAuthorized(request: NextRequest): boolean {
  if (request.headers.get("x-vercel-cron")) return true;

  const auth = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && auth === `Bearer ${secret}`;
}

// billing_webhook_events.payload keeps the billing provider's raw webhook
// JSON, which can carry customer details. Nothing live reads it: the admin
// revenue pages read the normalized billing_transactions ledger the webhook
// writes. RETENTION_DAYS covers a full fiscal year of accounting
// reconciliation plus card-network chargeback windows (typically <=180
// days) -- short of "forever."
//
// Only the payload is scrubbed; id/type/created_at/processed_at are left
// alone, so webhook dedup on the event id keeps working unchanged.
const RETENTION_DAYS = 400;

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await admin
    .from("billing_webhook_events")
    .update({ payload: { redacted: true }, payload_redacted_at: new Date().toISOString() })
    .lt("created_at", cutoff)
    .is("payload_redacted_at", null)
    .select("id");

  if (error) {
    console.error("[redact-webhook-payloads] Failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ redacted: data?.length ?? 0 });
}

// Vercel Cron invokes scheduled routes with GET (see vercel.json); POST stays
// for manual runs with `Authorization: Bearer $CRON_SECRET`. This route used
// to export POST only, so every scheduled run was rejected with a 405.
export const GET = POST;
