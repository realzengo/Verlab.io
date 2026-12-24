import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { advanceVideoJob, VIDEO_JOB_COLUMNS, type VideoJobRow } from "@/lib/server/video-jobs";
import { serverError } from "@/lib/server/api-error";
import { isCronAuthorized } from "@/lib/server/cron-auth";

export const maxDuration = 120;

/**
 * Backstop for /api/webhooks/replicate: actively polls Replicate for the
 * status of every video_generations row still in flight, so a job finishes
 * correctly even if Replicate's webhook delivery is dropped, delayed, or
 * never configured (e.g. local dev, where Replicate can't reach localhost
 * at all). advanceVideoJob is idempotent against a job the webhook already
 * finished (short-circuits on status/credits_charged), so this can run on a
 * tight interval without risking a double charge.
 */
async function handle(request: NextRequest): Promise<NextResponse> {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("video_generations")
    .select(VIDEO_JOB_COLUMNS)
    .in("status", ["queued", "processing"])
    .not("replicate_prediction_id", "is", null)
    .returns<VideoJobRow[]>();

  if (error) {
    return serverError("cron/video-poll", error);
  }

  const webhookUrl = request.nextUrl.protocol === "https:" ? `${request.nextUrl.origin}/api/webhooks/replicate` : undefined;
  await Promise.all((rows ?? []).map((row) => advanceVideoJob(row, admin, { webhookUrl })));

  return NextResponse.json({ checked: rows?.length ?? 0 });
}

// Vercel Cron invokes its paths with GET -- with only POST exported, the
// vercel.json schedule never actually ran this backstop. POST stays for
// manual/bearer-token triggering.
export const GET = handle;
export const POST = handle;
