// Shared "finish a video job" logic, called from two places that must stay
// in lockstep: the Replicate webhook handler (src/app/api/webhooks/replicate/route.ts,
// the primary completion path) and the cron reconciliation sweep
// (src/app/api/cron/video-poll/route.ts, the backstop for missed/failed
// webhook deliveries). Factored out once rather than duplicated so those two
// callers can never drift on charging/storage/status logic.
//
// Migrated off fal.ai onto Replicate (see replicate-video.ts) -- this only
// advances rows with a replicate_prediction_id populated. Any row still
// "queued"/"processing" from before this migration (fal_request_id
// populated, replicate_prediction_id null) has no completion path left and
// will age out via the existing STALE_JOB_MS timeout in
// /api/generate-video's GET handler rather than being specially migrated.
import { createAdminClient } from "@/lib/supabase/admin";
import { getVideoJobResult, downloadVideoAsset } from "./replicate-video";
import { chargeUser } from "./credits";
import { recordUsageEvent } from "./usage";
import { slugifyModelName } from "@/lib/config/pricing";
import { describeGenerationFailure } from "./generation-error";
import { isOwnStoragePath } from "./storage-paths";
import { advanceCloneToVideoStage, restoreSourceAudio, type CloneJobParams } from "./video-clone";

const STORAGE_BUCKET = "videos";

/** Past this age an unfinished job is given up on. Video renders genuinely take minutes. */
export const STALE_JOB_MS = 20 * 60 * 1000;
/** Clone runs two predictions back to back (frame, then the motion transfer). */
export const CLONE_STALE_JOB_MS = 40 * 60 * 1000;
const IN_FLIGHT = ["queued", "processing"];

export interface VideoJobRow {
  id: string;
  user_id: string;
  mode: "create" | "edit" | "motion";
  model: string;
  replicate_model: string | null;
  replicate_prediction_id: string | null;
  status: "queued" | "processing" | "completed" | "failed";
  credits_quoted: number;
  credits_charged: number | null;
  created_at: string;
  /** Only read for Clone rows (params.cloneStage) -- see video-clone.ts. */
  params?: Partial<CloneJobParams> | null;
  /** Clone rows' source clip -- Object swap copies its soundtrack onto the render. */
  source_video_path?: string | null;
}

/** Column list every advanceVideoJob caller selects -- shared so the webhook, cron and dev reconcile can't drift. */
export const VIDEO_JOB_COLUMNS =
  "id, user_id, mode, model, replicate_model, replicate_prediction_id, status, credits_quoted, credits_charged, created_at, params, source_video_path";

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * Advances one video_generations row by checking Replicate's current job
 * status and, if finished, uploading the result into Storage and charging
 * credits. Safe to call repeatedly / concurrently for the same row (both the
 * "already settled" short-circuit and the credit charge are idempotent) --
 * the webhook and cron sweep can and will race each other for the same job.
 */
export async function advanceVideoJob(
  row: VideoJobRow,
  admin: AdminClient = createAdminClient(),
  options: { webhookUrl?: string } = {}
): Promise<void> {
  if (row.status === "completed" || row.status === "failed") return;
  if (!row.replicate_prediction_id) return; // submit always sets this before the row is visible to either caller

  try {
    const result = await getVideoJobResult(row.replicate_prediction_id);

    if (result.status !== "succeeded") {
      const isTerminalFailure = result.status === "failed" || result.status === "canceled" || result.status === "aborted";
      if (isTerminalFailure) {
        await admin
          .from("video_generations")
          .update({ status: "failed", ...describeGenerationFailure("video-jobs", result.errorMessage) })
          .eq("id", row.id)
          .in("status", IN_FLIGHT);
        return;
      }
      if (row.status === "queued") {
        await admin.from("video_generations").update({ status: "processing" }).eq("id", row.id).eq("status", "queued");
      }
      return;
    }

    if (!result.videoUrl) throw new Error("Replicate reported success but returned no video output");

    // A Clone row's first prediction renders a still frame, not the video --
    // hand it off to the motion-transfer stage instead of storing it as output.
    if (row.mode === "motion" && row.params?.cloneStage === "frame") {
      await advanceCloneToVideoStage({ ...row, replicate_prediction_id: row.replicate_prediction_id }, result.videoUrl, admin, options.webhookUrl);
      return;
    }
    const video = await downloadVideoAsset(result.videoUrl);
    // Object swap keeps everything but the named change, sound included --
    // Kling composes a soundtrack of its own, so the clip's is put back.
    const bytes =
      row.mode === "motion" && row.params?.tool === "object_swap" && isOwnStoragePath(row.user_id, row.source_video_path)
        ? await restoreSourceAudio(video.bytes, row.source_video_path, admin)
        : video.bytes;

    const outputPath = `${row.user_id}/${row.id}/output.mp4`;
    const { error: uploadError } = await admin.storage
      .from(STORAGE_BUCKET)
      .upload(outputPath, bytes, { contentType: video.contentType, upsert: true });
    if (uploadError) throw new Error(`Video storage upload failed: ${uploadError.message}`);

    // Replicate doesn't hand back a separate thumbnail the way fal's
    // response shape sometimes did -- v1 has no server-side frame-extraction
    // fallback (no ffmpeg dependency added for this), so the UI falls back
    // to the <video> element's own first-frame render instead. thumbnail_path
    // is left untouched rather than nulled: Clone rows already set it to
    // their generated first frame during the frame stage.

    // Record the completed row -- and, critically, output_video_path --
    // right after the upload succeeds and before any further step that can
    // fail. Charging used to run first: if the credits_charged claim or
    // chargeUser call failed, the outer catch below marked the row "failed"
    // with output_video_path never set, even though the file was already
    // sitting in Storage -- an orphan with no DB row ever pointing at it
    // again (nothing but a full bucket-vs-table reconciliation would ever
    // find it). Persisting the path first means a later charging hiccup can
    // only affect billing, never strand the file. And unlike a thrown
    // exception, a PostgREST-level error here doesn't propagate on its own
    // -- checked explicitly so that failure mode doesn't silently skip both
    // the completion write and the cleanup below.
    //
    // A row the timeout sweep failed while this render was downloading is
    // completed anyway: the video exists, so hand it over.
    const { data: completed, error: completeError } = await admin
      .from("video_generations")
      .update({ status: "completed", error_message: null, output_video_path: outputPath })
      .eq("id", row.id)
      .select("id");

    if (completeError) {
      // Nothing will ever reference outputPath now -- remove it rather than
      // orphaning it, same posture as generate-voiceover's segment routes.
      const { error: cleanupError } = await admin.storage.from(STORAGE_BUCKET).remove([outputPath]);
      if (cleanupError) console.error("[video-jobs] Failed to remove orphaned storage object:", cleanupError);
      throw new Error(`Failed to record completed video: ${completeError.message}`);
    }

    if (!completed || completed.length === 0) {
      // Deleted by its owner mid-render: don't leave the file behind, don't charge.
      await admin.storage.from(STORAGE_BUCKET).remove([outputPath]);
      return;
    }

    // Atomically claim the charge for this row: only the caller whose
    // UPDATE actually matches a still-null credits_charged row goes on to
    // call chargeUser. If the webhook and cron sweep both reach this point
    // for the same job, exactly one of them wins the claim -- the loser's
    // UPDATE affects zero rows and it skips charging entirely, so the user
    // is never billed twice for one render.
    try {
      const { data: claimed } = await admin
        .from("video_generations")
        .update({ credits_charged: row.credits_quoted })
        .eq("id", row.id)
        .is("credits_charged", null)
        .select("id");

      if (claimed && claimed.length > 0) {
        await chargeUser(row.user_id, row.credits_quoted, "Video Generation", `video.${row.mode}.${slugifyModelName(row.model)}`);
      }
    } catch (creditError) {
      // The video is already rendered, stored, and marked completed above --
      // a ledger failure here shouldn't undo that (mirrors generate-image/route.ts).
      console.error("[credits] Failed to deduct for video generation:", creditError);
    }

    void recordUsageEvent("video", row.user_id, { generationId: row.id, mode: row.mode, model: row.model });
  } catch (error) {
    // Everything that lands here (a status check, a download, an upload) can
    // be a passing network problem, and the render itself is already paid for.
    // Leave the row in flight so the cron tries again in two minutes; give up
    // only once it's past the age where the UI calls it timed out.
    const staleMs = row.mode === "motion" ? CLONE_STALE_JOB_MS : STALE_JOB_MS;
    if (Date.now() - new Date(row.created_at).getTime() < staleMs) {
      console.error(`[video-jobs] ${row.id} hit an error, will retry:`, error);
      return;
    }
    await admin
      .from("video_generations")
      .update({ status: "failed", ...describeGenerationFailure("video-jobs", error) })
      .eq("id", row.id)
      .in("status", IN_FLIGHT);
  }
}
