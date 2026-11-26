import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { advanceVideoJob, VIDEO_JOB_COLUMNS, type VideoJobRow } from "@/lib/server/video-jobs";
import { advanceClipProjectForPrediction } from "@/lib/server/clips/projects";

// A clip project's moment-finding LLM pass runs in after() off this request
// (~70s for an hour of transcript, longer for 3 hours).
export const maxDuration = 300;

/**
 * Replicate's completion callback for every video job submitted with a
 * `webhook` URL (see submitVideoJob in replicate-video.ts), and for clip
 * projects' WhisperX transcriptions (startTranscription in
 * clips/transcribe.ts). This is the primary completion path;
 * /api/cron/video-poll and /api/cron/clips-poll are the backstops for
 * missed/failed deliveries. Replaces /api/webhooks/fal.
 *
 * Not behind Supabase auth (same as /api/webhooks/paddle) -- Replicate has
 * no session to present. Signature
 * verification (Replicate signs webhooks per
 * https://replicate.com/docs/topics/webhooks/verify-webhook, using a
 * per-account secret from replicate.webhooks.default.secret.get()) is NOT
 * implemented here yet -- same gap the fal webhook this replaces had.
 *
 * Until that's in place, this handler treats the request body as
 * UNTRUSTED beyond one field: id (the prediction id -- Replicate's webhook
 * body is the prediction object itself). Nothing from the payload is ever
 * used to decide a job succeeded, to price it, or to determine what got
 * stored -- advanceVideoJob() and advanceClipProject() always re-derive the
 * real status and result from Replicate itself via our own
 * API-token-authenticated call. So the worst a spoofed POST can do is trigger an
 * early, harmless re-check of a real in-flight job's status -- it can't
 * fabricate a completion, and it can't affect billing for a job that hasn't
 * actually finished on Replicate's side.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: { id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const predictionId = body.id;
  if (!predictionId) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("video_generations")
    .select(VIDEO_JOB_COLUMNS)
    .eq("replicate_prediction_id", predictionId)
    .maybeSingle<VideoJobRow>();

  if (!row) {
    // A clip project's transcript, or not a prediction id we recognize
    // (stale/cleaned-up row, or noise) -- 200 either way so Replicate doesn't
    // keep retrying a delivery we'll never act on.
    await advanceClipProjectForPrediction(predictionId);
    return NextResponse.json({ ok: true });
  }

  // Passed through for multi-stage jobs (Clone's frame -> video handoff) so
  // the follow-up prediction also completes via this webhook.
  await advanceVideoJob(row, admin, { webhookUrl: `${request.nextUrl.origin}/api/webhooks/replicate` });

  return NextResponse.json({ ok: true });
}
