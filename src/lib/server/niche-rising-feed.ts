import { rankRising, type ScoredVideo } from "@/lib/niche-discovery";
import type { TranscriptAnalysis } from "@/lib/types";

/** Just enough of a row to rank it. The page's full rows are read after. */
export const RANKING_COLUMNS = "id, platform, author, view_count, follower_count, posted_at, niche_category, transcript_analysis";

export interface RankingRow extends ScoredVideo {
  transcript_analysis: TranscriptAnalysis | null;
}

/** PostgREST filter for a feed query: a video that was checked and failed
 * (a presenter, poor quality, not English) never shows. One not checked yet
 * still can. */
export const CURATED = "transcript_analysis->>is_faceless.is.null,and(transcript_analysis->>is_faceless.eq.true,or(transcript_analysis->>quality.is.null,transcript_analysis->>quality.gte.3),or(transcript_analysis->>english.is.null,transcript_analysis->>english.eq.true))";

export function isVerifiedFaceless(row: { transcript_analysis: TranscriptAnalysis | null }): boolean {
  const verdict = row.transcript_analysis;
  return verdict?.status === "analyzed" && verdict.is_faceless && (verdict.quality ?? 3) >= 3 && verdict.english !== false;
}

const PAGE_ROWS = 1_000;
const POOL_MAX = 4_000;
// With this many checked videos the feed can stand on them alone.
const VERIFIED_ENOUGH = 60;

interface RangeQuery {
  range(from: number, to: number): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

/** Ids of the whole feed, best first. `buildQuery` must return a fresh,
 * ordered query over RANKING_COLUMNS each time it is called. */
export async function risingIds(buildQuery: () => RangeQuery, keep: (rows: RankingRow[]) => RankingRow[] = (rows) => rows): Promise<string[]> {
  const pool: RankingRow[] = [];
  while (pool.length < POOL_MAX) {
    const { data, error } = await buildQuery().range(pool.length, pool.length + PAGE_ROWS - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as RankingRow[];
    pool.push(...rows);
    if (rows.length < PAGE_ROWS) break;
  }
  const kept = keep(pool);
  const verified = kept.filter(isVerifiedFaceless);
  // The clock moves by the hour, so turning a page doesn't reshuffle it.
  const now = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  return rankRising(verified.length >= VERIFIED_ENOUGH ? verified : kept, now, isVerifiedFaceless).map((row) => row.id);
}

/** Rows in the order of their ids; the database returns them in any order. */
export function inOrder<T extends { id: string }>(ids: string[], rows: T[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
