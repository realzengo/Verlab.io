"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, RotateCw, SearchX, Share2, VenetianMask, Wand2, type LucideIcon } from "lucide-react";
import { TikTokIcon, YouTubeIcon } from "@/components/landing/PlatformIcons";
import { VIDEO_GRID, VideoGridSkeleton } from "@/components/skeletons/DashboardSkeletons";
import {
  DEFAULT_VIDEO_TIME_WINDOW,
  EMPTY_VIDEO_RANGE_FILTERS,
  NicheSearch,
  NicheToolbar,
  PaginationControls,
  PlatformSwitch,
  PUBLISHING_DATE_OPTIONS,
  type VideoPlatformFilter,
  type VideoRangeFilters,
  type VideoSort,
  type VideoTimeWindow,
} from "@/components/features/NicheTopBar";
import { useNicheSidebar, useNicheSidebarSync } from "@/components/dashboard/NicheSidebarContext";
import { VideoDetailModal } from "@/components/features/VideoDetailModal";
import { SavedVideosProvider, useSavedVideos } from "@/components/features/SavedVideosContext";
import { useVideoCover } from "@/components/features/useVideoCover";
import { cn } from "@/lib/utils";
import { isPlainTextSafe, SHORT_TEXT_MAX } from "@/lib/validation";
import type { FormatTag, TrendingVideo } from "@/lib/types";

// Chosen to divide evenly into every breakpoint of the results grid
// (2/3/5/6 columns, see VIDEO_GRID) once the first six have gone to the
// spotlight, so the first page never leaves a ragged last row. Raised from
// 20 -- with deep paging now actually reaching the whole cached pool, a
// bigger page is the difference between the feed reading as a sample and
// reading as a catalog.
export const VIDEOS_PER_PAGE = 36;

const FORMAT_TAG_LABEL: Partial<Record<FormatTag, string>> = {
  top5_ranking: "Top 5 Ranking",
  roblox_gaming: "Roblox/Gaming",
  commentary: "Commentary",
  animation_2d: "2D Animation",
  // "other" intentionally has no label -- not shown as a badge.
};

// Shown while a cover loads or when it is missing: near-black, each leaning
// a little towards a colour, so a gap still reads as a picture.
const CARD_GRADIENTS = [
  "from-[#2c3038] to-[#0e0f12]",
  "from-[#262c44] to-[#0d0e14]",
  "from-[#38282c] to-[#120e0f]",
  "from-[#223334] to-[#0c1111]",
  "from-[#363023] to-[#12100c]",
  "from-[#302a40] to-[#0f0d14]",
];

export function gradientForId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return CARD_GRADIENTS[hash % CARD_GRADIENTS.length];
}

export const PLATFORM_BADGE: Record<
  TrendingVideo["platform"],
  { label: string; icon: typeof YouTubeIcon }
> = {
  tiktok: { label: "TikTok", icon: TikTokIcon },
  youtube: { label: "YouTube", icon: YouTubeIcon },
};

export function formatCompactNumber(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(count);
}

export function formatTimeAgo(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const posted = new Date(isoDate).getTime();
  if (Number.isNaN(posted)) return null;
  const diffMs = Date.now() - posted;
  const diffMinutes = Math.floor(diffMs / (60 * 1000));
  if (diffMinutes < 60) return `${Math.max(diffMinutes, 1)}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) return `${diffWeeks}w ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}


/** The caption with its hashtags taken out. Falls back to the raw title for a
 * caption that was nothing but hashtags. */
export function captionWithoutHashtags(title: string): string {
  return title.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/\s+/g, " ").trim() || title;
}

/** How many times over a video outran its creator's own following: "23×".
 * Null when it didn't, or when the following isn't known. */
function reachLabel(video: TrendingVideo): string | null {
  if (video.followerCount <= 0) return null;
  const times = video.viewCount / video.followerCount;
  if (times < 2) return null;
  return `${times >= 10 ? formatCompactNumber(Math.round(times)) : times.toFixed(1).replace(/\.0$/, "")}×`;
}

function followersLabel(video: TrendingVideo): string {
  return `${formatCompactNumber(video.followerCount)} ${video.platform === "youtube" ? "subscribers" : "followers"}`;
}

/** The cover itself, over a dark ground that shows until it loads. */
function CoverImage({ video, className }: { video: TrendingVideo; className?: string }) {
  const cover = useVideoCover(video);
  return (
    <>
      <span className={cn("absolute inset-0 bg-gradient-to-br", gradientForId(video.id))} />
      {cover.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover.src} alt="" referrerPolicy="no-referrer" onError={cover.onError} loading="lazy" decoding="async" className={cn("absolute inset-0 h-full w-full object-cover", className)} />
      )}
    </>
  );
}

function PlatformMark({ platform, className }: { platform: TrendingVideo["platform"]; className?: string }) {
  const { icon: Icon, label } = PLATFORM_BADGE[platform];
  return (
    <span title={label} className={cn("flex h-7 w-7 items-center justify-center rounded-[9px] bg-white", className)}>
      <Icon className="h-3.5 w-3.5" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

function SaveButton({ video, className }: { video: TrendingVideo; className?: string }) {
  const { isSaved, toggleSave } = useSavedVideos();
  const saved = isSaved(video.id);
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        toggleSave(video);
      }}
      aria-label={saved ? "Remove from liked" : "Save video"}
      aria-pressed={saved}
      className={cn(
        "vs-plate flex h-8 w-8 cursor-pointer items-center justify-center rounded-full outline-none transition-[opacity,background-color,scale] hover:bg-black focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white active:scale-90",
        !saved && "pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100 pointer-fine:group-focus-visible/card:opacity-100",
        className
      )}
    >
      <Heart className={cn("h-4 w-4 transition-colors", saved && "fill-[#ff3b5c] text-[#ff3b5c]")} />
    </button>
  );
}

const openOnKey = (open: () => void) => (event: React.KeyboardEvent) => {
  if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  open();
};

/** A video as its cover and nothing around it. The number that matters sits
 * on the picture; pointing at it opens the caption, the other numbers and
 * the way to bend it. */
export function TrendingVideoCard({ video, onOpen }: { video: TrendingVideo; onOpen: (video: TrendingVideo) => void }) {
  const timeAgo = formatTimeAgo(video.postedAt);
  const reach = reachLabel(video);
  const analysis = video.transcriptAnalysis?.status === "analyzed" ? video.transcriptAnalysis : null;
  const formats = (analysis?.format_tags ?? []).flatMap((tag) => FORMAT_TAG_LABEL[tag] ?? []);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(video)}
      onKeyDown={openOnKey(() => onOpen(video))}
      aria-label={`${captionWithoutHashtags(video.title)}, @${video.author}, ${video.views} views`}
      className="group/card @container relative isolate aspect-[9/16] min-w-0 cursor-pointer overflow-hidden rounded-[18px] bg-[#0e0f12] text-white outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-(--app-canvas)"
    >
      <CoverImage video={video} className="transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover/card:scale-[1.04]" />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.28),transparent_24%,transparent_48%,rgba(0,0,0,0.86))]" />
      <span className="absolute inset-0 bg-black/45 opacity-0 transition-opacity duration-300 pointer-fine:group-hover/card:opacity-100 pointer-fine:group-focus-visible/card:opacity-100" />

      <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
        <PlatformMark platform={video.platform} />
        {reach && (
          <span title="Views against the creator's following" className="flex h-7 items-center rounded-[9px] bg-white px-2 text-[13px] font-semibold tabular-nums text-[#0c0c0c]">
            {reach}
          </span>
        )}
      </div>
      <SaveButton video={video} className="absolute right-2.5 top-2.5 z-10" />
      {/* No pointer to open the card with: the way to bend it is always there. */}
      <Link href="/bend" onClick={(event) => event.stopPropagation()} aria-label="Bend it" className="vs-btn absolute bottom-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-[11px]! p-0! pointer-fine:hidden">
        <Wand2 className="h-4 w-4" />
      </Link>

      <div className="absolute inset-x-0 bottom-0 p-3 pointer-coarse:pr-14 @[13rem]:p-3.5">
        <p className="flex items-baseline gap-1.5 leading-none">
          <span className="text-[26px] font-semibold tracking-[-0.04em] tabular-nums @[13rem]:text-[30px]">{video.views}</span>
          <span className="text-[13px] font-medium text-white/75">views</span>
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-[13px] leading-5 text-white/75">
          <span className="truncate font-medium text-white">@{video.author}</span>
          {timeAgo && <span className="hidden shrink-0 @[11rem]:inline">{timeAgo}</span>}
        </p>

        <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] pointer-fine:group-hover/card:grid-rows-[1fr] pointer-fine:group-focus-within/card:grid-rows-[1fr] pointer-fine:group-focus-visible/card:grid-rows-[1fr]">
          <div className="invisible min-h-0 overflow-hidden transition-[visibility] duration-300 pointer-fine:group-hover/card:visible pointer-fine:group-focus-within/card:visible pointer-fine:group-focus-visible/card:visible">
            <p className="line-clamp-2 pt-2 text-[13px] leading-[18px] text-white/85">{captionWithoutHashtags(video.title)}</p>
            {(analysis?.is_faceless || formats.length > 0) && (
              <p className="flex items-center gap-1.5 pt-2 text-xs font-medium text-white/75">
                {analysis?.is_faceless && <VenetianMask className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{[analysis?.is_faceless && "Faceless", ...formats].filter(Boolean).join(", ")}</span>
              </p>
            )}
            <p className="flex items-center gap-3 pt-2.5 text-xs font-medium tabular-nums text-white/85">
              <span className="flex items-center gap-1" title="Likes">
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                {formatCompactNumber(video.likeCount)}
              </span>
              <span className="flex items-center gap-1" title="Comments">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {formatCompactNumber(video.commentCount)}
              </span>
              <span className="hidden items-center gap-1 @[11rem]:flex" title="Shares">
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                {formatCompactNumber(video.shareCount)}
              </span>
            </p>
            <Link href="/bend" onClick={(event) => event.stopPropagation()} className="vs-btn mt-3 flex h-10 w-full items-center justify-center gap-2 text-sm">
              <Wand2 className="h-4 w-4" />
              Bend it
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/** How many videos the spotlight takes off the top of the feed. */
const SPOTLIGHT_COUNT = 6;

/** The top of the feed, ranked: the first video large, the next five beside it. */
function Spotlight({ videos, label, onOpen }: { videos: TrendingVideo[]; label: string; onOpen: (video: TrendingVideo) => void }) {
  const [first, ...rest] = videos;
  const reach = reachLabel(first);
  const facts = [
    { name: "Likes", value: formatCompactNumber(first.likeCount) },
    { name: "Comments", value: formatCompactNumber(first.commentCount) },
    reach ? { name: "Its audience", value: reach } : { name: "Shares", value: formatCompactNumber(first.shareCount) },
  ];

  return (
    <section aria-label={label} className="grid gap-2 @xl:gap-3 @4xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(first)}
        onKeyDown={openOnKey(() => onOpen(first))}
        aria-label={`Number one: ${captionWithoutHashtags(first.title)}`}
        className="group/card flex min-w-0 cursor-pointer gap-4 rounded-[26px] bg-(--vs-grey) p-2 outline-none focus-visible:ring-2 focus-visible:ring-primary @xl:gap-7 @xl:p-3 dark:bg-[#17191c]"
      >
        <div className="relative isolate aspect-[9/16] w-[42%] shrink-0 self-start overflow-hidden rounded-[18px] bg-[#0e0f12] @xl:w-[264px]">
          <CoverImage video={first} className="transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover/card:scale-[1.04]" />
          <PlatformMark platform={first.platform} className="absolute left-2.5 top-2.5" />
          <SaveButton video={first} className="absolute right-2.5 top-2.5" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col py-2 pr-2 @xl:py-4 @xl:pr-4">
          <p className="text-[13px] font-medium leading-5 text-subtle @xl:text-sm">{label}</p>
          <p className="vs-title mt-1.5 text-[46px] leading-[0.9] text-heading @xl:mt-2 @xl:text-[96px] @4xl:text-[60px] @6xl:text-[96px]">{first.views}</p>
          <p className="mt-3 line-clamp-3 text-[15px] font-semibold leading-[1.35] tracking-[-0.02em] text-heading @xl:mt-5 @xl:text-[22px]">{captionWithoutHashtags(first.title)}</p>
          <p className="mt-2 truncate text-[13px] text-subtle @xl:text-sm">
            @{first.author}
            {first.followerCount > 0 && <span className="hidden @xl:inline">, {followersLabel(first)}</span>}
          </p>

          <div className="mt-auto">
            <dl className="hidden gap-8 whitespace-nowrap pt-5 @xl:flex @4xl:gap-4 @6xl:gap-8">
              {facts.map((fact) => (
                <div key={fact.name}>
                  <dd className="text-2xl font-semibold leading-7 tracking-[-0.03em] tabular-nums text-heading">{fact.value}</dd>
                  <dt className="mt-0.5 text-[13px] text-subtle">{fact.name}</dt>
                </div>
              ))}
            </dl>
            <span className="vs-btn mt-4 flex h-10 w-full items-center justify-center text-sm @xl:mt-5 @xl:h-12 @xl:w-fit @xl:px-7 @xl:text-[15px]">See why it works</span>
          </div>
        </div>
      </div>

      <ol className="flex min-w-0 flex-col gap-2">
        {rest.map((video, index) => {
          const rowReach = reachLabel(video);
          return (
            <li key={video.id} className="flex min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onOpen(video)}
                className="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-[18px] bg-(--vs-grey) p-2 pr-4 text-left outline-none transition-colors hover:bg-(--vs-grey-hover) focus-visible:ring-2 focus-visible:ring-primary @xl:gap-4 @xl:pr-5 dark:bg-[#17191c] dark:hover:bg-(--vs-grey)"
              >
                <span className="vs-title w-8 shrink-0 text-center text-[28px] leading-none text-heading @xl:w-10 @xl:text-[34px]">{index + 2}</span>
                <span className="relative isolate h-[68px] w-[52px] shrink-0 overflow-hidden rounded-[11px] bg-[#0e0f12]">
                  <CoverImage video={video} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[15px] font-semibold leading-5 tracking-[-0.01em] text-heading @xl:line-clamp-1">{captionWithoutHashtags(video.title)}</span>
                  <span className="mt-0.5 block truncate text-[13px] leading-5 text-subtle">@{video.author}</span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className="block text-lg font-semibold leading-6 tracking-[-0.03em] text-heading">{video.views}</span>
                  <span className="hidden text-[13px] leading-5 text-subtle @xl:block">{rowReach ? `${rowReach} audience` : "views"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Nothing to show, or something went wrong: one icon, one line, one way on. */
function FeedMessage({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[26px] bg-(--vs-grey) px-6 py-14 text-center dark:bg-[#17191c]">
      <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-(--vs-panel) text-heading dark:bg-white/10">
        <Icon className="h-6 w-6" strokeWidth={1.75} />
      </span>
      <p className="vs-title mt-5 text-[26px] leading-none text-heading sm:text-[32px]">{title}</p>
      <p className="mt-3 max-w-sm text-balance text-[15px] leading-6 text-subtle">{text}</p>
      {action && (
        <button type="button" onClick={action.onClick} className="vs-btn mt-6 h-11 px-6 text-sm">
          {action.label}
        </button>
      )}
    </div>
  );
}

function LikedVideosSection({
  videos,
  loading,
  onOpen,
  onDiscover,
}: {
  videos: TrendingVideo[];
  loading: boolean;
  onOpen: (video: TrendingVideo) => void;
  onDiscover: () => void;
}) {
  if (loading) return <VideoGridSkeleton />;
  if (videos.length === 0) {
    return <FeedMessage icon={Heart} title="No liked videos yet" text="Tap the heart on any video and it stays here for later." action={{ label: "Discover videos", onClick: onDiscover }} />;
  }
  return (
    <div className={VIDEO_GRID}>
      {videos.map((video) => (
        <TrendingVideoCard key={video.id} video={video} onOpen={onOpen} />
      ))}
    </div>
  );
}

// Hard ceiling on how long a page fetch is allowed to hang before the UI
// gives up and shows an error instead of spinning forever. Kept comfortably
// above the API route's own maxDuration (60s) so the server's own timeout
// fires first under normal conditions — this is purely a client-side
// backstop for the case where the connection is dropped silently instead of
// a response ever coming back.
const FETCH_TIMEOUT_MS = 70_000;

type NicheFinderView = "discover" | "liked";

export function NicheFinder(props: {
  initialVideos: TrendingVideo[];
  initialHasMore: boolean;
  nicheCounts: Record<string, number>;
  availableNiches: string[];
}) {
  // SavedVideosProvider has to sit above NicheFinderInner (not inside it) so
  // its own useSavedVideos() call — driving the "Liked" tab's grid — has a
  // provider to read from.
  return (
    <SavedVideosProvider>
      <NicheFinderInner {...props} />
    </SavedVideosProvider>
  );
}

function NicheFinderInner({
  initialVideos,
  initialHasMore,
  nicheCounts,
  availableNiches,
}: {
  initialVideos: TrendingVideo[];
  initialHasMore: boolean;
  nicheCounts: Record<string, number>;
  availableNiches: string[];
}) {
  const [activeView, setActiveView] = useState<NicheFinderView>("discover");
  const { savedVideos, savedVideosLoading } = useSavedVideos();

  const [videoPlatform, setVideoPlatform] = useState<VideoPlatformFilter>("all");
  const [videoTimeWindow, setVideoTimeWindow] = useState<VideoTimeWindow>(DEFAULT_VIDEO_TIME_WINDOW);
  const [videoRangeFilters, setVideoRangeFilters] = useState<VideoRangeFilters>(EMPTY_VIDEO_RANGE_FILTERS);
  const [videoSort, setVideoSort] = useState<VideoSort>("views");
  // The input box updates this on every keystroke; videoQuery (the value
  // that actually drives the fetch below) only picks it up on submit, so
  // typing doesn't fire a request per character.
  const [queryDraft, setQueryDraft] = useState("");
  const [videoQuery, setVideoQuery] = useState("");
  // Subtle inline note (not a hard error) shown when a submitted search
  // gets rejected client-side for containing control characters or raw
  // HTML tags -- see isPlainTextSafe's gate in submitVideoQuery below.
  const [queryError, setQueryError] = useState<string | null>(null);

  function submitVideoQuery(raw: string) {
    const trimmed = raw.trim();
    if (trimmed && !isPlainTextSafe(trimmed, SHORT_TEXT_MAX)) {
      setQueryError("That search contains characters that aren't supported.");
      return;
    }
    setQueryError(null);
    setVideoQuery(trimmed);
  }
  const { selected: selectedVideoNiches, clear: clearNiche } = useNicheSidebar();
  const activeNiche = selectedVideoNiches.size > 0 ? [...selectedVideoNiches][0] : null;
  const [detailVideo, setDetailVideo] = useState<TrendingVideo | null>(null);

  useNicheSidebarSync(availableNiches, nicheCounts);

  // Videos are fetched a page at a time from /api/niches/[niche]/videos —
  // that route owns the "scrape once, cache in Supabase, paginate from
  // there" logic, so this component just asks for a page and renders it.
  const [videos, setVideos] = useState<TrendingVideo[]>(initialVideos);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [videosLoading, setVideosLoading] = useState(false);
  const [videosError, setVideosError] = useState<string | null>(null);
  const [videoPage, setVideoPage] = useState(1);
  // Bumped by "Try again", so the same request can run once more.
  const [attempt, setAttempt] = useState(0);
  // True when nothing cleared the requested view-count floor and the server
  // dropped it to show the closest matches instead of an empty page.
  const [videosRelaxedFilters, setVideosRelaxedFilters] = useState(false);

  // Paging also happens from the rail at the bottom of the grid (after
  // scrolling through a full page of results), so changing page always
  // jumps back to the top -- otherwise the new page loads in off-screen,
  // below whatever the user had scrolled down to see.
  const feedRef = useRef<HTMLDivElement>(null);
  function handleVideoPageChange(nextPage: number) {
    setVideoPage(nextPage);
    feedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Reset to page 1 whenever a filter (not the page itself) changes.
  // Adjusting state during render — rather than in an effect — avoids an
  // extra commit/fetch round-trip.
  const filtersKey = `${activeNiche ?? "all"}:${videoPlatform}:${videoTimeWindow}:${videoSort}:${videoQuery}:${JSON.stringify(videoRangeFilters)}`;
  const [lastFiltersKey, setLastFiltersKey] = useState(filtersKey);
  if (filtersKey !== lastFiltersKey) {
    setLastFiltersKey(filtersKey);
    setVideoPage(1);
  }
  const effectiveVideoPage = filtersKey !== lastFiltersKey ? 1 : videoPage;

  // The server already rendered these exact params for the first paint —
  // skip the redundant duplicate fetch on mount. Compared against a fixed
  // snapshot (not a boolean flag) so this stays correct under React Strict
  // Mode's dev-only double-invoke, which would otherwise flip a boolean
  // guard on the throwaway first pass and fetch for real on the second.
  // Only trusted when the SSR pass actually returned videos — an empty SSR
  // result is indistinguishable from a real "no matches" here, so a null
  // snapshot (never equal to a paramsKey string) forces a real client fetch
  // instead of permanently freezing on a possibly-transient SSR hiccup.
  const initialParamsRef = useRef(initialVideos.length > 0 ? filtersKey + ":1" : null);

  // Only the response from the most recently issued request is ever applied
  // to state — belt-and-suspenders alongside AbortController so a slower
  // older request can never clobber a faster newer one's result.
  const latestRequestIdRef = useRef(0);

  useEffect(() => {
    const paramsKey = `${filtersKey}:${effectiveVideoPage}`;
    if (attempt === 0 && paramsKey === initialParamsRef.current) return;

    const requestId = ++latestRequestIdRef.current;
    const controller = new AbortController();
    // A dropped/hung connection never rejects the fetch on its own — this
    // is what guarantees the "Fetching fresh videos…" state always resolves
    // to something (data or an error) instead of spinning indefinitely.
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, FETCH_TIMEOUT_MS);

    async function loadVideos() {
      setVideosLoading(true);
      setVideosError(null);
      try {
        const qs = new URLSearchParams({
          page: String(effectiveVideoPage),
          limit: String(VIDEOS_PER_PAGE),
          platform: videoPlatform,
          timeWindow: videoTimeWindow,
          sort: videoSort,
        });
        if (videoQuery) qs.set("q", videoQuery);
        if (videoRangeFilters.viewsMin) qs.set("viewsMin", videoRangeFilters.viewsMin);
        if (videoRangeFilters.viewsMax) qs.set("viewsMax", videoRangeFilters.viewsMax);
        if (videoRangeFilters.followersMin) qs.set("followersMin", videoRangeFilters.followersMin);
        if (videoRangeFilters.followersMax) qs.set("followersMax", videoRangeFilters.followersMax);
        if (videoRangeFilters.outlierMin) qs.set("outlierMin", videoRangeFilters.outlierMin);
        if (videoRangeFilters.outlierMax) qs.set("outlierMax", videoRangeFilters.outlierMax);
        if (videoRangeFilters.viewsPerHourMin) qs.set("viewsPerHourMin", videoRangeFilters.viewsPerHourMin);
        if (videoRangeFilters.viewsPerHourMax) qs.set("viewsPerHourMax", videoRangeFilters.viewsPerHourMax);
        if (videoRangeFilters.countries.length > 0) qs.set("country", videoRangeFilters.countries.join(","));
        if (videoRangeFilters.faceless) qs.set("faceless", "true");

        const res = await fetch(`/api/niches/${encodeURIComponent(activeNiche ?? "all")}/videos?${qs.toString()}`, {
          signal: controller.signal,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json || !Array.isArray(json.videos)) {
          throw new Error((json && typeof json.error === "string" && json.error) || "Failed to load videos");
        }
        if (latestRequestIdRef.current !== requestId) return;
        setVideos(json.videos);
        setHasMore(Boolean(json.hasMore));
        setVideosRelaxedFilters(Boolean(json.relaxedFilters));
      } catch (err) {
        if (latestRequestIdRef.current !== requestId) return;
        // A superseded request (filters/page changed again before this one
        // finished) is aborted too — that's not a real failure, the newer
        // request's own loadVideos() call owns the loading/error state.
        if (err instanceof DOMException && err.name === "AbortError" && !timedOut) return;
        setVideos([]);
        setVideosRelaxedFilters(false);
        setVideosError(
          timedOut ? "Taking too long to load. Try again." : "Couldn't load videos. Try again."
        );
      } finally {
        clearTimeout(timeoutId);
        if (latestRequestIdRef.current === requestId) setVideosLoading(false);
      }
    }

    loadVideos();
    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [activeNiche, videoPlatform, videoTimeWindow, videoSort, videoQuery, videoRangeFilters, effectiveVideoPage, filtersKey, attempt]);

  const viewTabs: { id: NicheFinderView; label: string; count?: number }[] = [
    { id: "discover", label: "Discover" },
    { id: "liked", label: "Liked", count: savedVideos.length },
  ];

  // Country only ever narrows YouTube results (TikTok has no region), so it
  // goes once the switch leaves YouTube -- the Filters count can then never
  // point at a field that isn't in the dialog.
  function handlePlatformChange(next: VideoPlatformFilter) {
    setVideoPlatform(next);
    if (next !== "youtube" && videoRangeFilters.countries.length > 0) {
      setVideoRangeFilters({ ...videoRangeFilters, countries: [] });
    }
  }

  function resetEverything() {
    setVideoPlatform("all");
    setVideoTimeWindow(DEFAULT_VIDEO_TIME_WINDOW);
    setVideoRangeFilters(EMPTY_VIDEO_RANGE_FILTERS);
    setQueryDraft("");
    setQueryError(null);
    setVideoQuery("");
    clearNiche();
  }

  // The ranked opening only where the ranking is true: the first page, most
  // viewed first, and enough videos left to fill a grid under it.
  const showSpotlight = effectiveVideoPage === 1 && videoSort === "views" && !videosRelaxedFilters && videos.length >= SPOTLIGHT_COUNT * 2;
  const spotlightWindow = PUBLISHING_DATE_OPTIONS.find((option) => option.id === videoTimeWindow);
  const spotlightLabel = `Most viewed${activeNiche ? ` in ${activeNiche}` : ""}, ${(spotlightWindow?.label ?? "Any time").toLowerCase()}`;

  return (
    // @container: the grid's columns follow this section's width.
    <section className="@container">
      <div className="flex flex-col items-center pb-12 text-center sm:pb-16">
        <p className="max-w-[520px] text-balance text-base leading-6 text-body sm:text-[17px]">The shorts breaking out on TikTok and YouTube. Find one that fits, see why it works, make it yours.</p>
        <div className="mt-7 flex w-full justify-center text-left">
          <NicheSearch
            query={queryDraft}
            onQueryChange={setQueryDraft}
            onSubmit={(value) => {
              setActiveView("discover");
              submitVideoQuery(value);
            }}
            error={queryError}
            loading={videosLoading}
          />
        </div>
      </div>

      <div ref={feedRef} className="flex min-h-10 scroll-mt-[calc(var(--app-nav-h)+12px)] items-center justify-between gap-3">
        <div role="tablist" aria-label="Niche Finder view" className="flex items-baseline gap-4 sm:gap-6">
          {viewTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeView === tab.id}
              onClick={() => setActiveView(tab.id)}
              className={cn(
                "vs-title flex cursor-pointer items-start gap-1 rounded-[6px] text-[24px] leading-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50 sm:text-[32px]",
                activeView === tab.id ? "text-heading" : "text-heading/30 hover:text-heading/60"
              )}
            >
              {tab.label}
              {tab.count ? <span className="font-sans text-[13px] font-semibold leading-4 tracking-normal tabular-nums">{tab.count}</span> : null}
            </button>
          ))}
        </div>
        {activeView === "discover" && <PlatformSwitch value={videoPlatform} onChange={handlePlatformChange} />}
      </div>

      {activeView === "liked" ? (
        <div className="mt-5">
          <LikedVideosSection videos={savedVideos} loading={savedVideosLoading} onOpen={setDetailVideo} onDiscover={() => setActiveView("discover")} />
        </div>
      ) : (
        <>
          <NicheToolbar
            platform={videoPlatform}
            timeWindow={videoTimeWindow}
            onTimeWindowChange={setVideoTimeWindow}
            rangeFilters={videoRangeFilters}
            onApplyRangeFilters={setVideoRangeFilters}
            onClearRangeFilters={() => setVideoRangeFilters(EMPTY_VIDEO_RANGE_FILTERS)}
            sort={videoSort}
            onSortChange={setVideoSort}
          />

          {/* Priority order: a real error always wins (even if stale videos
              are still in state), then the loading skeleton -- which is
              guaranteed to resolve to one of the other branches within
              FETCH_TIMEOUT_MS -- then videos, then the empty fallback.
              Nothing here can spin forever. */}
          {videosError ? (
            <FeedMessage icon={RotateCw} title="That didn't load" text={videosError} action={{ label: "Try again", onClick: () => setAttempt((n) => n + 1) }} />
          ) : videosLoading ? (
            <div role="status" aria-label="Loading videos">
              {/* An uncached niche is scraped on demand, which is slow
                  enough to warrant saying so -- only when nothing was on
                  screen yet, since a cached niche swaps in near-instantly. */}
              {activeNiche && videos.length === 0 && (
                <p className="mb-4 text-sm text-subtle">Fetching fresh {activeNiche} videos. The first look at a niche can take up to a minute.</p>
              )}
              <VideoGridSkeleton count={12} />
            </div>
          ) : videos.length > 0 ? (
            <div className="flex flex-col gap-2 @xl:gap-3">
              {videosRelaxedFilters && (
                <p className="rounded-[14px] bg-(--vs-grey) px-4 py-3 text-sm text-body">Nothing passed your view filter, so these are the closest matches.</p>
              )}
              {showSpotlight && <Spotlight videos={videos.slice(0, SPOTLIGHT_COUNT)} label={spotlightLabel} onOpen={setDetailVideo} />}
              <div className={VIDEO_GRID}>
                {videos.slice(showSpotlight ? SPOTLIGHT_COUNT : 0).map((video) => (
                  <TrendingVideoCard key={video.id} video={video} onOpen={setDetailVideo} />
                ))}
              </div>
            </div>
          ) : (
            <FeedMessage icon={SearchX} title="Nothing matches" text="Try a wider niche, or let go of a filter or two." action={{ label: "Reset everything", onClick: resetEverything }} />
          )}

          {/* At the foot of the grid, where a full page of results ends. */}
          {!videosError && videos.length > 0 && (effectiveVideoPage > 1 || hasMore) && (
            <div className="mt-10 flex justify-center">
              <PaginationControls page={effectiveVideoPage} hasMore={hasMore} onPageChange={handleVideoPageChange} />
            </div>
          )}
        </>
      )}

      {detailVideo && (
        <VideoDetailModal
          key={detailVideo.id}
          video={detailVideo}
          relatedVideos={activeView === "liked" ? savedVideos : videos}
          onClose={() => setDetailVideo(null)}
          onSelectVideo={setDetailVideo}
        />
      )}
    </section>
  );
}
