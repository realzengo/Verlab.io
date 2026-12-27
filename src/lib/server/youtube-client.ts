import "server-only";
import { humanizeViewCount, type ScrapedChannel } from "@/lib/server/apify-client";
import { filterByLanguage } from "@/lib/server/language-filter";
import { LONG_VIDEO_ID_PREFIX } from "@/lib/niche-discovery";
import type { NicheBendVideoType } from "@/lib/types";

// Maps the country filter's 2-letter YouTube regionCode to that country's
// dominant YouTube-search language, in both forms the pipeline needs: an
// ISO 639-1 code for the API's own `relevanceLanguage` param (biases which
// videos search.list surfaces at all), and an ISO 639-3 code for franc-based
// post-filtering in language-filter.ts (confirms what actually got
// returned). Must stay in sync with COUNTRY_OPTIONS in NicheTopBar.tsx.
const COUNTRY_LANGUAGE: Record<string, { iso1: string; iso3: string }> = {
  US: { iso1: "en", iso3: "eng" },
  GB: { iso1: "en", iso3: "eng" },
  CA: { iso1: "en", iso3: "eng" },
  AU: { iso1: "en", iso3: "eng" },
  DE: { iso1: "de", iso3: "deu" },
  FR: { iso1: "fr", iso3: "fra" },
  IN: { iso1: "hi", iso3: "hin" },
  BR: { iso1: "pt", iso3: "por" },
  MX: { iso1: "es", iso3: "spa" },
  NL: { iso1: "nl", iso3: "nld" },
  SE: { iso1: "sv", iso3: "swe" },
  PH: { iso1: "en", iso3: "eng" },
  JP: { iso1: "ja", iso3: "jpn" },
  KR: { iso1: "ko", iso3: "kor" },
  ES: { iso1: "es", iso3: "spa" },
  IT: { iso1: "it", iso3: "ita" },
};

export type YoutubeErrorCode = "not_configured" | "quota_exceeded" | "provider_error";

export class YoutubeError extends Error {
  code: YoutubeErrorCode;
  // The HTTP status, when the API answered at all.
  status?: number;

  constructor(code: YoutubeErrorCode, message: string, status?: number) {
    super(message);
    this.name = "YoutubeError";
    this.code = code;
    this.status = status;
  }
}

const YOUTUBE_BASE_URL = "https://www.googleapis.com/youtube/v3";

interface YoutubeApiError {
  error?: { errors?: { reason?: string }[]; message?: string };
}

export async function youtubeGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new YoutubeError("not_configured", "YouTube is not configured (missing YOUTUBE_API_KEY).");
  }

  // YOUTUBE_BASE_URL already has a path segment ("/youtube/v3"), so
  // `new URL(path, base)` can't be used here — a leading "/" in `path` would
  // replace the base's path instead of appending to it. Concatenate instead.
  const endpoint = new URL(`${YOUTUBE_BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    endpoint.searchParams.set(key, value);
  }

  // Google APIs accept the key as an x-goog-api-key header -- kept out of the
  // URL so it never lands in request-URL logs or traces.
  const response = await fetch(endpoint, {
    headers: { "x-goog-api-key": apiKey },
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as YoutubeApiError | null;
    const reason = body?.error?.errors?.[0]?.reason;
    if (reason === "quotaExceeded" || reason === "dailyLimitExceeded") {
      throw new YoutubeError("quota_exceeded", "YouTube Data API daily quota exceeded");
    }
    throw new YoutubeError(
      "provider_error",
      `YouTube API request failed (${response.status}): ${body?.error?.message ?? "unknown error"}`,
      response.status
    );
  }

  return (await response.json()) as T;
}

interface YoutubeSearchItem {
  id?: { videoId?: string };
}

interface YoutubeSearchResponse {
  items?: YoutubeSearchItem[];
}

const SEARCH_PAGE_SIZE = 50;

/** YouTube's own length groups: under 4 minutes, 4 to 20, over 20. */
type SearchDuration = "short" | "medium" | "long";

// One search.list call. The API counts these apart from everything else (100
// a day), so each one is limited to a single page of 50.
async function searchVideoIds(
  query: string,
  duration: SearchDuration,
  sinceDays: number,
  regionCode: string | null
): Promise<string[]> {
  const params: Record<string, string> = {
    part: "snippet",
    q: query,
    type: "video",
    videoDuration: duration,
    // order=viewCount ignores the country and its language, so a search for
    // one country has to go by relevance instead.
    order: regionCode ? "relevance" : "viewCount",
    relevanceLanguage: (regionCode && COUNTRY_LANGUAGE[regionCode]?.iso1) || "en",
    publishedAfter: new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000).toISOString(),
    safeSearch: "moderate",
    maxResults: String(SEARCH_PAGE_SIZE),
  };
  if (regionCode) params.regionCode = regionCode;
  const data = await youtubeGet<YoutubeSearchResponse>("/search", params);
  return (data.items ?? []).flatMap((item) => item.id?.videoId ?? []);
}

interface YoutubeVideoItem {
  id?: string;
  snippet?: {
    title?: string;
    publishedAt?: string;
    channelId?: string;
    channelTitle?: string;
    defaultAudioLanguage?: string;
    liveBroadcastContent?: string;
    thumbnails?: { high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } };
  };
  statistics?: {
    viewCount?: string;
    likeCount?: string;
    commentCount?: string;
  };
  contentDetails?: {
    duration?: string;
  };
}

interface YoutubeVideosResponse {
  items?: YoutubeVideoItem[];
}

// search.list doesn't return statistics — a separate videos.list call (1
// quota unit for up to 50 ids per call) is required to get view/like counts,
// matching what the trending grid needs to sort/display by. Chunked into
// batches of 50. contentDetails comes at no extra quota cost (videos.list is
// 1 unit regardless of how many `part`s are requested) and holds the real
// duration, which is what tells a Short from a long video.
async function fetchVideoDetails(ids: string[]): Promise<YoutubeVideoItem[]> {
  const items: YoutubeVideoItem[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const data = await youtubeGet<YoutubeVideosResponse>("/videos", {
      part: "snippet,statistics,contentDetails",
      id: batch.join(","),
    });
    items.push(...(data.items ?? []));
  }
  return items;
}

// YouTube expanded Shorts eligibility from 60s to 3 minutes in 2024 — 180s is
// the current real cutoff, not the older 60s rule.
const SHORTS_MAX_DURATION_SECONDS = 180;

function parseIsoDurationSeconds(iso: string): number | null {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!match) return null;
  const [, hours, minutes, seconds] = match;
  return (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60 + (Number(seconds) || 0);
}

interface YoutubeChannelItem {
  id?: string;
  statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean };
  snippet?: {
    title?: string;
    country?: string;
    thumbnails?: { high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } };
  };
}

interface YoutubeChannelsResponse {
  items?: YoutubeChannelItem[];
}

export interface YoutubeChannelDetails {
  subscriberCount: number;
  avatarUrl: string;
  /** The channel's self-declared country (uppercased 2-letter code), empty
   * string if the channel never set one. This is the only country signal
   * YouTube's API actually verifies against the creator's own account
   * settings -- search.list's regionCode is a relevance bias, not a filter
   * (see searchVideoIds), so this is what strict country filtering in
   * searchYoutubeVideos below matches against instead. */
  country: string;
}

// channels.list is 1 quota unit for up to 50 ids regardless of which `part`s
// are requested, same batching model as fetchVideoDetails — chunked here
// since a niche's videos can span more than 50 distinct channels. Requesting
// snippet alongside statistics is free real channel-avatar data (and the
// channel's declared country) in the same call, not an extra request.
async function fetchChannelDetails(channelIds: string[]): Promise<Map<string, YoutubeChannelDetails>> {
  const unique = [...new Set(channelIds)];
  const details = new Map<string, YoutubeChannelDetails>();

  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50);
    const data = await youtubeGet<YoutubeChannelsResponse>("/channels", {
      part: "statistics,snippet",
      id: batch.join(","),
    });
    for (const item of data.items ?? []) {
      if (!item.id) continue;
      details.set(item.id, {
        subscriberCount: item.statistics?.hiddenSubscriberCount ? 0 : Number(item.statistics?.subscriberCount) || 0,
        avatarUrl: item.snippet?.thumbnails?.high?.url ?? item.snippet?.thumbnails?.medium?.url ?? item.snippet?.thumbnails?.default?.url ?? "",
        country: item.snippet?.country?.toUpperCase() ?? "",
      });
    }
  }

  return details;
}

export interface TrendingYoutubeVideo {
  id: string;
  channelId: string;
  title: string;
  views: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  followerCount: number;
  coverUrl: string;
  videoUrl: string;
  author: string;
  avatarUrl: string;
  hashtag: string;
  postedAt: string | null;
}

function mapVideoItem(
  item: YoutubeVideoItem,
  query: string,
  channelDetails: Map<string, YoutubeChannelDetails>,
  allowedCountries: string[] | null
): TrendingYoutubeVideo | null {
  if (!item.id || !item.snippet?.channelId) return null;
  // A live stream has no length or final view count yet.
  if (item.snippet.liveBroadcastContent && item.snippet.liveBroadcastContent !== "none") return null;
  const seconds = parseIsoDurationSeconds(item.contentDetails?.duration ?? "");
  if (!seconds) return null;
  const viewCount = Number(item.statistics?.viewCount) || 0;
  const thumb =
    item.snippet?.thumbnails?.high?.url ?? item.snippet?.thumbnails?.medium?.url ?? item.snippet?.thumbnails?.default?.url;
  const details = channelDetails.get(item.snippet.channelId);

  // A selected country list is a soft preference, not a hard gate: most
  // channels never set one at all (it's blank by default), so treating
  // "unset" as a mismatch was rejecting the vast majority of otherwise-good
  // candidates. Only reject when the channel DID declare a country and it's
  // not one of the selected ones -- an unset country is allowed through.
  if (allowedCountries && allowedCountries.length > 0) {
    const declaredCountry = details?.country;
    if (declaredCountry && !allowedCountries.includes(declaredCountry)) return null;
  }

  return {
    // Namespaced so a YouTube video id can never collide with a TikTok aweme
    // id in the shared trending_videos table (same reasoning as the
    // `platform` column, belt-and-suspenders on the primary key itself).
    id: `${seconds > SHORTS_MAX_DURATION_SECONDS ? LONG_VIDEO_ID_PREFIX : "yt_"}${item.id}`,
    channelId: item.snippet.channelId,
    title: item.snippet?.title?.trim() || "Untitled video",
    views: humanizeViewCount(viewCount),
    viewCount,
    likeCount: Number(item.statistics?.likeCount) || 0,
    commentCount: Number(item.statistics?.commentCount) || 0,
    // YouTube's public API doesn't expose a share count.
    shareCount: 0,
    followerCount: details?.subscriberCount ?? 0,
    coverUrl: thumb ?? "",
    videoUrl: `https://www.youtube.com/watch?v=${item.id}`,
    author: item.snippet?.channelTitle?.trim() || "Unknown channel",
    avatarUrl: details?.avatarUrl ?? "",
    hashtag: query,
    postedAt: item.snippet?.publishedAt ?? null,
  };
}

export interface YoutubeSearchRequest {
  query: string;
  durations: SearchDuration[];
}

/**
 * Runs every search, then returns Shorts and long videos together with their
 * real numbers, each video once. `regionCodes` narrows to channels from those
 * countries; without any, only English videos come back.
 */
export async function searchYoutubeVideos(
  requests: YoutubeSearchRequest[],
  sinceDays: number,
  regionCodes: string[] = []
): Promise<TrendingYoutubeVideo[]> {
  const allowedCountries = regionCodes.length > 0 ? regionCodes.map((c) => c.toUpperCase()) : null;
  // search.list takes one country; the full list is checked in mapVideoItem.
  const regionHint = allowedCountries ? allowedCountries[0] : null;

  const searches = requests.flatMap(({ query, durations }) => durations.map((duration) => ({ query, duration })));
  const settled = await Promise.allSettled(searches.map(({ query, duration }) => searchVideoIds(query, duration, sinceDays, regionHint)));
  const failed = settled.find((outcome) => outcome.status === "rejected");
  // One failed search out of several still leaves good results to show.
  if (failed && settled.every((outcome) => outcome.status === "rejected")) throw failed.reason;
  if (failed) console.warn("[youtube] some searches failed:", failed.reason);

  const queryById = new Map<string, string>();
  settled.forEach((outcome, i) => {
    if (outcome.status !== "fulfilled") return;
    for (const id of outcome.value) if (!queryById.has(id)) queryById.set(id, searches[i].query);
  });

  const targetLanguage = (regionHint && COUNTRY_LANGUAGE[regionHint]?.iso3) || "eng";
  const targetAudio = (regionHint && COUNTRY_LANGUAGE[regionHint]?.iso1) || "en";
  const details = (await fetchVideoDetails([...queryById.keys()])).filter((item) => {
    // The language the creator set decides; the title is checked below.
    const audio = item.snippet?.defaultAudioLanguage?.toLowerCase();
    return !audio || audio === "zxx" || audio === "und" || audio.startsWith(targetAudio);
  });
  const channelDetails = await fetchChannelDetails(details.flatMap((item) => item.snippet?.channelId ?? []));

  const videos = details.flatMap((item) => mapVideoItem(item, queryById.get(item.id ?? "") ?? "", channelDetails, allowedCountries) ?? []);
  return filterByLanguage(videos, targetLanguage).sort((a, b) => b.viewCount - a.viewCount);
}

// --- One channel's top videos, for Niche Bending and analyze_creator (see
// scrapeChannelVideosWithUrls in apify-client.ts). The official API instead
// of a paid scraper: a bend costs a few quota units here, nothing else.

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

const VIDEO_URL = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/i;

// The channels.list lookup for a link, or null when it can't be placed on a
// channel. A video link resolves to the channel that posted it.
async function channelLookupForUrl(url: string): Promise<Record<string, string> | null> {
  const channelId = url.match(/youtube\.com\/channel\/(UC[\w-]{22})/i);
  if (channelId) return { id: channelId[1] };
  const handle = url.match(/youtube\.com\/@([^/?#]+)/i);
  if (handle) return { forHandle: decodeSegment(handle[1]) };
  const user = url.match(/youtube\.com\/user\/([^/?#]+)/i);
  if (user) return { forUsername: decodeSegment(user[1]) };
  // Legacy /c/ links have no lookup of their own, but most match the
  // channel's handle. A miss falls through to the scraper.
  const custom = url.match(/youtube\.com\/c\/([^/?#]+)/i);
  if (custom) return { forHandle: decodeSegment(custom[1]) };

  const video = url.match(VIDEO_URL);
  if (!video) return null;
  const data = await youtubeGet<YoutubeVideosResponse>("/videos", { part: "snippet", id: video[1] });
  const owner = data.items?.[0]?.snippet?.channelId;
  return owner ? { id: owner } : null;
}

export interface YoutubeChannelInfo {
  id: string;
  title: string;
  avatarUrl?: string;
}

export async function fetchYoutubeChannelInfo(url: string): Promise<YoutubeChannelInfo | null> {
  const lookup = await channelLookupForUrl(url);
  if (!lookup) return null;
  const data = await youtubeGet<YoutubeChannelsResponse>("/channels", { part: "snippet", ...lookup });
  const item = data.items?.[0];
  if (!item?.id) return null;
  const thumbnails = item.snippet?.thumbnails;
  return {
    id: item.id,
    title: item.snippet?.title?.trim() ?? "",
    avatarUrl: thumbnails?.high?.url ?? thumbnails?.medium?.url ?? thumbnails?.default?.url,
  };
}

interface YoutubePlaylistItemsResponse {
  items?: { contentDetails?: { videoId?: string } }[];
  nextPageToken?: string;
}

// Next to a channel's "UU…" uploads playlist, YouTube keeps one per type:
// "UULF…" holds only its long-form videos and "UUSH…" only its Shorts.
// Undocumented but long-stable (live-checked 2026-12-14). A channel with none
// of a type has no such playlist, and the API answers 404.
const UPLOADS_PLAYLIST_PREFIX: Record<NicheBendVideoType | "all", string> = {
  "long-form": "UULF",
  shorts: "UUSH",
  all: "UU",
};

// Newest first, 50 a page at 1 quota unit each (plus 1 per 50 for views), so
// the top videos are picked from the newest 500 of a type. That covers nearly
// every faceless channel whole and keeps a bend to about 21 units of the
// 10,000 a day Niche Finder also draws on.
const CHANNEL_LISTING_MAX_PAGES = 10;

async function listUploadIds(channelId: string, type: NicheBendVideoType | "all", maxPages: number): Promise<string[]> {
  const playlistId = `${UPLOADS_PLAYLIST_PREFIX[type]}${channelId.slice(2)}`;
  const ids: string[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < maxPages; page++) {
    let data: YoutubePlaylistItemsResponse;
    try {
      data = await youtubeGet<YoutubePlaylistItemsResponse>("/playlistItems", {
        part: "contentDetails",
        playlistId,
        maxResults: "50",
        ...(pageToken ? { pageToken } : {}),
      });
    } catch (error) {
      if (page === 0 && error instanceof YoutubeError && error.status === 404) return [];
      throw error;
    }
    for (const item of data.items ?? []) {
      if (item.contentDetails?.videoId) ids.push(item.contentDetails.videoId);
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return ids;
}

async function listTopVideosOfType(channelId: string, type: NicheBendVideoType, limit: number) {
  const ids = await listUploadIds(channelId, type, CHANNEL_LISTING_MAX_PAGES);
  if (ids.length === 0) return [];

  const buildUrl = (id: string) =>
    type === "shorts" ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;

  return (await fetchVideoDetails(ids))
    .filter((item): item is YoutubeVideoItem & { id: string } => Boolean(item.id))
    .map((item) => ({ item, viewCount: Number(item.statistics?.viewCount) || 0 }))
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, limit)
    .map(({ item, viewCount }) => ({
      title: item.snippet?.title?.trim() || "Untitled",
      views: humanizeViewCount(viewCount),
      url: buildUrl(item.id),
    }));
}

/**
 * A channel's highest-viewed videos of one type, highest first. When the
 * channel has none of that type, the other type is listed instead (and
 * `videoType` says so). Returns null when the link can't be placed on a
 * channel, or when YouTube's per-type playlists can't be trusted for it, so
 * the caller can fall back to a scraper. An empty `videos` means the channel
 * really has no public videos.
 */
export async function listYoutubeChannelTopVideos(
  url: string,
  videoType: NicheBendVideoType,
  limit: number
): Promise<ScrapedChannel | null> {
  const channel = await fetchYoutubeChannelInfo(url);
  if (!channel) return null;

  const base = { channelName: channel.title || url, avatarUrl: channel.avatarUrl };

  const videos = await listTopVideosOfType(channel.id, videoType, limit);
  if (videos.length > 0) return { ...base, videoType, videos };

  const otherType: NicheBendVideoType = videoType === "shorts" ? "long-form" : "shorts";
  const otherVideos = await listTopVideosOfType(channel.id, otherType, limit);
  if (otherVideos.length > 0) return { ...base, videoType: otherType, videos: otherVideos };

  // Neither typed playlist has anything. If the full uploads list does (only
  // live streams, or YouTube dropped the typed playlists), this listing isn't
  // the answer; let the scraper try.
  const anyUploads = await listUploadIds(channel.id, "all", 1);
  return anyUploads.length > 0 ? null : { ...base, videoType, videos: [] };
}
