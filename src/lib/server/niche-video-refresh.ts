import { revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchNicheTrendingVideos, searchTikTokKeyword } from "@/lib/server/sociavault-client";
import { searchYoutubeVideos } from "@/lib/server/youtube-client";
import { DISCOVERY_PHRASES, isWorthSaving } from "@/lib/niche-discovery";
import { NICHE_HASHTAGS, type NicheName } from "@/lib/niches-catalog";
import { TRENDING_VIDEOS_CACHE_TAG } from "@/lib/server/trending-videos";
import { batchUpsertTrendingVideos } from "@/lib/server/trending-videos-batch-upsert";

export type VideoPlatform = "tiktok" | "youtube";

// Cache-aside knobs. Unlike a flat one-time batch size, the pool a niche
// needs to satisfy a request now scales with how deep the caller has
// paginated — page 3 at limit=20 needs 60 cached rows, not a fixed 150 —
// which is what gives the "infinite" pagination feel: the cache grows on
// demand as the user keeps hitting Next, instead of being capped upfront.
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const BACKFILL_BUFFER = 40;
const KEYWORD_SEARCH_TARGET = 60;
// Lock TTL: long enough to cover a full scrape across a niche's keywords,
// short enough that a crashed request doesn't wedge the niche for a day.
const LOCK_TTL_MS = 2 * 60 * 1000;

type SupabaseAdmin = ReturnType<typeof createAdminClient>;
type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

// YouTube's regionCode biases search relevance toward a country — TikTok has
// no equivalent (SociaVault's hashtag search takes no region param), so
// TikTok rows are always tagged 'global' regardless of what's requested.
export const GLOBAL_REGION = "global";

export async function isNicheCacheStale(
  supabase: SupabaseServer,
  niche: string,
  platform: VideoPlatform,
  country: string = GLOBAL_REGION
): Promise<boolean> {
  const { data, error } = await supabase
    .from("trending_videos")
    .select("refreshed_at")
    .eq("niche_category", niche)
    .eq("platform", platform)
    .eq("region", country)
    .order("refreshed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return true;

  return Date.now() - new Date(data.refreshed_at).getTime() >= CACHE_TTL_MS;
}

// Atomically flips this (niche, platform, country) lock row from idle (or
// abandoned-stale) to refreshing, so concurrent requests for the same stale
// niche don't each kick off their own scrape — only the request that wins
// the claim scrapes.
async function claimNicheRefresh(
  admin: SupabaseAdmin,
  niche: string,
  platform: VideoPlatform,
  country: string
): Promise<boolean> {
  const now = new Date();
  const staleBefore = new Date(now.getTime() - LOCK_TTL_MS).toISOString();

  const { data: updated, error: updateError } = await admin
    .from("niche_video_refresh_locks")
    .update({ status: "refreshing", started_at: now.toISOString() })
    .eq("niche_category", niche)
    .eq("platform", platform)
    .eq("country", country)
    .or(`status.eq.idle,started_at.lt.${staleBefore}`)
    .select("niche_category");

  if (!updateError && updated && updated.length > 0) return true;

  // No lock row exists yet for this (niche, platform, country) — first-ever
  // request. Insert one; if a concurrent request beat us to it, the primary
  // key conflict means we lost the race and simply skip scraping this time.
  const { error: insertError } = await admin
    .from("niche_video_refresh_locks")
    .insert({ niche_category: niche, platform, country, status: "refreshing", started_at: now.toISOString() });

  return !insertError;
}

async function releaseNicheRefresh(
  admin: SupabaseAdmin,
  niche: string,
  platform: VideoPlatform,
  country: string
): Promise<void> {
  await admin
    .from("niche_video_refresh_locks")
    .update({ status: "idle", finished_at: new Date().toISOString() })
    .eq("niche_category", niche)
    .eq("platform", platform)
    .eq("country", country);
}

// The niche's phrases take turns at random, so a niche keeps finding new
// creators instead of the same page of results.
const PHRASES_PER_REFRESH = 2;
const DISCOVERY_DAYS = 30;

function pickPhrases(niche: NicheName): string[] {
  const pool = [...DISCOVERY_PHRASES[niche]];
  return Array.from({ length: Math.min(PHRASES_PER_REFRESH, pool.length) }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
}

async function discoverTikTok(niche: NicheName, targetCount: number) {
  const [byHashtag, byPhrase] = await Promise.allSettled([
    fetchNicheTrendingVideos(NICHE_HASHTAGS[niche], targetCount + BACKFILL_BUFFER),
    searchTikTokKeyword(pickPhrases(niche)[0], KEYWORD_SEARCH_TARGET),
  ]);
  if (byHashtag.status === "rejected" && byPhrase.status === "rejected") throw byHashtag.reason;
  const found = [byHashtag, byPhrase].flatMap((outcome) => (outcome.status === "fulfilled" ? outcome.value : []));
  return [...new Map(found.map((video) => [video.id, video])).values()];
}

// Four searches: each phrase once for Shorts and once for long videos.
function discoverYoutube(niche: NicheName, region: string) {
  return searchYoutubeVideos(
    pickPhrases(niche).map((query, i) => ({ query, durations: ["short", i % 2 === 0 ? "medium" : "long"] })),
    DISCOVERY_DAYS,
    region === GLOBAL_REGION ? [] : [region]
  );
}

/** The niche a video was judged to be in, for finds already checked. A new
 * search under another niche must not move them back. */
export async function judgedNiches(admin: SupabaseAdmin, ids: string[]): Promise<Map<string, string>> {
  const niches = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 150) {
    const { data } = await admin
      .from("trending_videos")
      .select("id, niche_category")
      .in("id", ids.slice(i, i + 150))
      .eq("transcript_analysis->>method", "frames")
      .eq("transcript_analysis->>status", "analyzed");
    for (const row of data ?? []) if (row.niche_category) niches.set(row.id, row.niche_category);
  }
  return niches;
}

// Returns whether new rows were actually written, so the caller knows
// whether re-querying Supabase afterward is worth doing. `country` is a
// YouTube regionCode (e.g. "US"); ignored for TikTok, defaults to
// GLOBAL_REGION ("worldwide", no bias) for YouTube.
export async function refreshNicheVideoCache(
  admin: SupabaseAdmin,
  niche: NicheName,
  platform: VideoPlatform,
  targetCount: number,
  country: string = GLOBAL_REGION
): Promise<boolean> {
  const region = platform === "youtube" ? country : GLOBAL_REGION;
  const claimed = await claimNicheRefresh(admin, niche, platform, region);
  if (!claimed) return false;

  try {
    // Follower counts are not looked up here: each costs a SociaVault credit,
    // so they are only resolved for the page someone is looking at (see
    // backfillPageFollowerCounts in niche-video-query.ts).
    const found = platform === "tiktok" ? await discoverTikTok(niche, targetCount) : await discoverYoutube(niche, region);
    const scraped = found.filter(isWorthSaving);
    if (scraped.length === 0) return false;

    const refreshedAt = new Date().toISOString();
    const judged = await judgedNiches(admin, scraped.map((v) => v.id));
    const summary = await batchUpsertTrendingVideos(
      admin,
      scraped.map((v) => ({
        id: v.id,
        title: v.title,
        views: v.views,
        view_count: v.viewCount,
        like_count: v.likeCount,
        comment_count: v.commentCount,
        share_count: v.shareCount,
        follower_count: v.followerCount,
        cover_url: v.coverUrl,
        video_url: v.videoUrl,
        author: v.author,
        avatar_url: v.avatarUrl,
        hashtag: v.hashtag,
        niche_category: judged.get(v.id) ?? niche,
        platform,
        region,
        posted_at: v.postedAt,
        refreshed_at: refreshedAt,
      })),
      `niche-video-refresh:${platform}/${niche}/${region}`
    );
    if (summary.upsertedRows === 0) {
      console.error(`[niche-video-refresh] upsert failed entirely (${platform}/${niche}/${region})`);
      return false;
    }
    // New rows just landed -- expire the cached Niche Finder reads (see
    // trending-videos.ts) immediately instead of leaving the next visitor
    // looking at a pre-scrape snapshot for up to NICHE_FEED_CACHE_TTL_SECONDS.
    revalidateTag(TRENDING_VIDEOS_CACHE_TAG, { expire: 0 });
    return true;
  } catch (err) {
    console.error(`[niche-video-refresh] scrape failed (${platform}/${niche}/${region}):`, err);
    return false;
  } finally {
    await releaseNicheRefresh(admin, niche, platform, region);
  }
}
