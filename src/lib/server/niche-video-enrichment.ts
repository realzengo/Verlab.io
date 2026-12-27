import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_FEED_WINDOW_DAYS } from "@/lib/server/trending-videos";
import { JUDGE_BATCH, judgeVideos, type JudgeInput } from "@/lib/server/video-judge";
import { LONG_VIDEO_ID_PREFIX, VIRAL_VIEW_FLOOR } from "@/lib/niche-discovery";
import type { TranscriptAnalysis } from "@/lib/types";

const DEFAULT_LIMIT = 48;
const MAX_LIMIT = 300;
const CONCURRENCY = 3;
// Under the route's 300s, with room left to answer.
const TIME_BUDGET_MS = 240_000;

export interface EnrichmentTickResult {
  processed: number;
  analyzed: number;
  unavailable: number;
  failed: number;
  /** Still queued: the AI provider was down or out of credit. */
  deferred: number;
}

interface QueueRow {
  id: string;
  platform: "tiktok" | "youtube";
  title: string;
  author: string;
  cover_url: string;
}

// Videos nobody has looked at yet, plus the ones an older version gave up on
// because they had no transcript.
export const UNJUDGED = "transcript_analysis.is.null,and(transcript_analysis->>status.neq.analyzed,transcript_analysis->>method.is.null)";

/** The unchecked videos the feed would show, most viewed first. A video too
 * old or too small for the feed is never worth paying to check. */
async function loadQueue(admin: SupabaseClient, limit: number): Promise<QueueRow[]> {
  const since = new Date(Date.now() - DEFAULT_FEED_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const base = () =>
    admin
      .from("trending_videos")
      .select("id, platform, title, author, cover_url")
      .gte("posted_at", since)
      .or(UNJUDGED)
      .order("view_count", { ascending: false })
      .limit(limit);

  // One queue each, so the biggest numbers don't always win.
  const queues = await Promise.all([
    base().eq("platform", "tiktok").gte("view_count", VIRAL_VIEW_FLOOR.short),
    base().eq("platform", "youtube").like("id", `${LONG_VIDEO_ID_PREFIX}%`).gte("view_count", VIRAL_VIEW_FLOOR.long),
    base().eq("platform", "youtube").not("id", "like", `${LONG_VIDEO_ID_PREFIX}%`).gte("view_count", VIRAL_VIEW_FLOOR.short),
  ]);
  const lists = queues.map(({ data, error }) => {
    if (error) console.error("[niche-video-enrichment] queue read failed:", error.message);
    return (data ?? []) as QueueRow[];
  });

  const queue: QueueRow[] = [];
  for (let i = 0; queue.length < limit && lists.some((list) => i < list.length); i++) {
    for (const list of lists) if (list[i] && queue.length < limit) queue.push(list[i]);
  }
  return queue;
}

const toJudge = (row: QueueRow): JudgeInput => ({ id: row.id, platform: row.platform, title: row.title, author: row.author, coverUrl: row.cover_url });

/**
 * Looks at the next unchecked videos and stores what it saw. Safe to run as
 * often as needed: a checked video never comes back into the queue.
 */
export async function runNicheVideoEnrichmentTick(
  admin: SupabaseClient = createAdminClient() as SupabaseClient,
  batchSize: number = DEFAULT_LIMIT
): Promise<EnrichmentTickResult> {
  const result: EnrichmentTickResult = { processed: 0, analyzed: 0, unavailable: 0, failed: 0, deferred: 0 };
  const queue = await loadQueue(admin, Math.min(MAX_LIMIT, Math.max(1, batchSize)));
  const batches = Array.from({ length: Math.ceil(queue.length / JUDGE_BATCH) }, (_, i) => queue.slice(i * JUDGE_BATCH, (i + 1) * JUDGE_BATCH));
  const deadline = Date.now() + TIME_BUDGET_MS;
  let next = 0;
  // Two failed batches in a row mean the provider, not the videos.
  let failuresInARow = 0;

  async function worker() {
    for (let i = next++; i < batches.length && Date.now() < deadline && failuresInARow < 2; i = next++) {
      const batch = batches[i];
      let outcomes: Awaited<ReturnType<typeof judgeVideos>>;
      try {
        outcomes = await judgeVideos(batch.map(toJudge));
        failuresInARow = 0;
      } catch (error) {
        failuresInARow++;
        result.deferred += batch.length;
        console.warn("[niche-video-enrichment] check failed, videos stay queued:", error instanceof Error ? error.message : error);
        continue;
      }
      await Promise.all(
        batch.map(async (row) => {
          const outcome = outcomes.get(row.id);
          if (!outcome) {
            result.deferred++;
            return;
          }
          const stored: TranscriptAnalysis =
            outcome === "no_picture"
              ? { status: "unavailable", method: "frames", reason: "No picture to look at.", failed_at: new Date().toISOString() }
              : outcome;
          const { error } = await admin
            .from("trending_videos")
            .update({ transcript_analysis: stored, ...(stored.status === "analyzed" ? { niche_category: stored.niche } : {}) })
            .eq("id", row.id);
          result.processed++;
          if (error) {
            result.failed++;
            console.error(`[niche-video-enrichment] could not store ${row.id}:`, error.message);
          } else if (stored.status === "analyzed") result.analyzed++;
          else result.unavailable++;
        })
      );
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batches.length) }, worker));
  return result;
}
