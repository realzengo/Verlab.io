"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Eye, FileText, Heart, Lightbulb, Loader2, Play, X } from "lucide-react";
import {
  PLATFORM_BADGE,
  TrendingVideoCard,
  formatCompactNumber,
  formatTimeAgo,
  gradientForId,
} from "@/components/features/NicheFinder";
import { useSavedVideos } from "@/components/features/SavedVideosContext";
import { useVideoCover } from "@/components/features/useVideoCover";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { TrendingVideo } from "@/lib/types";

interface VideoIdea {
  title: string;
  emoji: string;
  description: string;
  targetAudience: string;
  productionNotes: string[];
  hashtags: string[];
}

interface VideoIdeasResponse {
  ideas: VideoIdea[];
  sourceContext: {
    niche: string;
    title: string;
    viewCount: number;
    velocity: number;
    outlierIndex: number;
  };
}

interface VideoInsights {
  outlierIndex: number;
  engagementRate: number;
  niche: {
    totalVideos: number;
    avgViews: number;
    rank: number;
    percentileTop: number;
    viewsVsAvg: number;
    engagementVsAvg: number;
  };
  creator: {
    basis: "peer_videos" | "follower_count";
    sampleSize: number;
    viewsVsReach: number;
  };
}

function parseHashtags(title: string): string[] {
  const matches = [...title.matchAll(/#(\w+)/g)].map((m) => m[1]);
  return [...new Set(matches)].slice(0, 8);
}

// videoUrl is always "https://www.tiktok.com/@<handle>/video/<id>" for TikTok
// rows (see mapAwemeItems in sociavault-client.ts) -- no equivalent exists
// for YouTube, which has no per-video channel URL stored.
function parseTikTokHandle(videoUrl: string): string | null {
  return /tiktok\.com\/@([^/]+)\/video\//.exec(videoUrl)?.[1] ?? null;
}

function formatFullDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Scales an "Nx" multiplier onto a 0-100 bar width -- capAt is the multiplier
// that fills the bar completely, past which it just stays full rather than
// growing unboundedly (a 40x outlier shouldn't need a 4x wider bar than a 10x one).
function xBarWidth(x: number, capAt = 10): number {
  return Math.max(0, Math.min(100, (x / capAt) * 100));
}

// The caption with its hashtags taken out -- they're listed once, under it,
// instead of twice. Falls back to the raw title for a caption that was
// nothing but hashtags.
function captionWithoutHashtags(title: string): string {
  return title.replace(/#\w+/g, "").replace(/\s+/g, " ").trim() || title;
}

const PRIMARY_BUTTON = "vs-btn inline-flex h-11 cursor-pointer items-center justify-center gap-2 px-4 text-sm font-semibold disabled:pointer-events-none";
const SECONDARY_BUTTON = "vs-edge inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[12px]! px-4 text-sm font-semibold text-heading";
/** A block of the panel: flat grey, no border. */
const BLOCK = "rounded-[16px] bg-(--vs-grey) p-4";

/** One derived metric over its bar. */
function InsightRow({ label, detail, value, barWidth }: { label: string; detail: string; value: string; barWidth: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-heading">{label}</p>
        <p className="text-sm font-semibold tabular-nums text-heading">{value}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-heading/10">
        <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] dark:bg-[#5c86ff]" style={{ width: `${barWidth}%` }} />
      </div>
      <p className="mt-1.5 truncate text-xs text-subtle">{detail}</p>
    </div>
  );
}

type PanelTab = "overview" | "ideas" | "similar";

function formatIdeaAsText(idea: VideoIdea): string {
  return [
    `${idea.title} ${idea.emoji}`,
    "",
    idea.description,
    "",
    `Target audience: ${idea.targetAudience}`,
    "",
    "Production notes:",
    ...idea.productionNotes.map((note) => `- ${note}`),
    "",
    `Hashtags: ${idea.hashtags.map((tag) => `#${tag}`).join(" ")}`,
  ].join("\n");
}

export function VideoDetailModal({
  video,
  relatedVideos,
  onClose,
  onSelectVideo,
}: {
  video: TrendingVideo;
  relatedVideos: TrendingVideo[];
  onClose: () => void;
  onSelectVideo: (video: TrendingVideo) => void;
}) {
  const { isSaved, toggleSave } = useSavedVideos();
  const saved = isSaved(video.id);
  const cover = useVideoCover(video);

  // Creator avatars are signed CDN links too, with no proxy to retry
  // through -- a broken one falls back to the platform mark.
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [tab, setTab] = useState<PanelTab>("overview");
  const [insights, setInsights] = useState<VideoInsights | null>(null);
  const [insightsError, setInsightsError] = useState(false);
  const [ideasResult, setIdeasResult] = useState<VideoIdeasResponse | null>(null);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);
  const [copiedIdeaIndex, setCopiedIdeaIndex] = useState<number | null>(null);

  function handleCopyIdea(idea: VideoIdea, index: number) {
    navigator.clipboard.writeText(formatIdeaAsText(idea)).then(() => {
      setCopiedIdeaIndex(index);
      setTimeout(() => setCopiedIdeaIndex((current) => (current === index ? null : current)), 1800);
    });
  }

  async function handleGenerateIdeas() {
    setIdeasLoading(true);
    setIdeasError(null);
    try {
      const res = await fetch(`/api/niches/videos/${encodeURIComponent(video.id)}/ideas`, { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(
          res.status === 402
            ? "Not enough credits to generate ideas."
            : (data && typeof data.error === "string" && data.error) || "Couldn't generate ideas. Try again."
        );
      }
      setIdeasResult(data);
    } catch (err) {
      setIdeasError(err instanceof Error ? err.message : "Couldn't generate ideas. Try again.");
    } finally {
      setIdeasLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/niches/videos/${encodeURIComponent(video.id)}/insights`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("failed"))))
      .then((data: VideoInsights) => setInsights(data))
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setInsightsError(true);
      });

    return () => controller.abort();
  }, [video.id]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // The caller only ever hands us whatever page of (often niche-mixed)
  // results it already had loaded in the background grid, so filtering that
  // down to this video's niche client-side regularly turns up just one or
  // two matches. Fetch this niche's own top videos directly instead, so the
  // "same niche" rail is actually populated regardless of what the parent
  // grid happened to have on hand.
  const [fetchedRelated, setFetchedRelated] = useState<TrendingVideo[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/niches/${encodeURIComponent(video.niche)}/videos?limit=24&sort=views`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("failed"))))
      .then((data: { videos: TrendingVideo[] }) => setFetchedRelated(data.videos))
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setFetchedRelated([]);
      });

    return () => controller.abort();
  }, [video.niche]);

  const PlatformIcon = PLATFORM_BADGE[video.platform].icon;
  const platformLabel = PLATFORM_BADGE[video.platform].label;
  const hashtags = parseHashtags(video.title);
  const handle = video.platform === "tiktok" ? parseTikTokHandle(video.videoUrl) : null;
  const profileUrl = handle ? `https://www.tiktok.com/@${handle}` : null;
  const timeAgo = formatTimeAgo(video.postedAt);

  // Fall back to the client-side filter while the fetch above is in flight
  // (or if it failed) so the rail isn't just empty in the meantime.
  const relatedPool = fetchedRelated ?? relatedVideos;
  const related = relatedPool.filter((v) => v.niche === video.niche && v.id !== video.id).slice(0, 12);

  const caption = captionWithoutHashtags(video.title);
  const postedOn = formatFullDate(video.postedAt);
  const stats = [
    { label: "Views", value: video.viewCount },
    { label: "Likes", value: video.likeCount },
    { label: "Comments", value: video.commentCount },
    { label: "Shares", value: video.shareCount },
  ];

  const tabs: { id: PanelTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "ideas", label: "Video ideas" },
    ...(related.length > 0 ? [{ id: "similar" as const, label: "Similar" }] : []),
  ];

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 sm:p-5" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Video by @${video.author}`}
        className="vs-modal relative flex h-dvh w-full max-w-[1180px] flex-col overflow-y-auto bg-(--vs-panel) sm:h-[min(92dvh,820px)] sm:rounded-[28px] md:flex-row md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* The stage. The whole picture links out to the real video. */}
        <div className="relative flex shrink-0 items-center justify-center bg-[#0b0c0e] p-4 md:min-w-0 md:flex-1 md:p-6">
          <a
            href={video.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Watch on ${platformLabel}`}
            className="group/cover relative block aspect-[9/16] h-[56dvh] max-w-full overflow-hidden rounded-[20px] bg-[#17191c] outline-none focus-visible:ring-2 focus-visible:ring-white md:h-full"
          >
            <span className={cn("absolute inset-0 bg-gradient-to-br", gradientForId(video.id))} />
            {cover.src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover.src} alt="" referrerPolicy="no-referrer" onError={cover.onError} decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover/cover:scale-[1.03]" />
            )}
            <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.3),transparent_22%,transparent_62%,rgba(0,0,0,0.75))]" />
            <span className="absolute left-3.5 top-3.5 flex h-8 items-center gap-1.5 rounded-[10px] bg-white px-2.5 text-xs font-semibold text-[#0c0c0c]">
              <PlatformIcon className="h-3.5 w-3.5" /> {platformLabel}
            </span>
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0c0c0c] transition-transform duration-300 group-hover/cover:scale-110">
              <Play className="ml-1 h-6 w-6 fill-current" />
            </span>
            <span className="absolute bottom-4 left-4 flex items-center gap-1.5 text-[15px] font-semibold tabular-nums text-white">
              <Eye className="h-4 w-4" aria-hidden="true" />
              {video.views}
              <span className="sr-only"> views</span>
            </span>
          </a>
        </div>

        <div className="flex min-h-0 w-full flex-col md:w-[420px] md:shrink-0 lg:w-[460px]">
          <div className="flex items-center gap-3 px-5 pb-4 pt-5 sm:px-6">
            {video.avatarUrl && !avatarFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={video.avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} className="h-11 w-11 shrink-0 rounded-full bg-(--vs-grey) object-cover" />
            ) : (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-(--vs-grey)">
                <PlatformIcon className="h-5 w-5" aria-label={platformLabel} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold leading-5 text-heading">@{video.author}</p>
              <p className="truncate text-[13px] leading-5 text-subtle" title={timeAgo ?? undefined}>
                {[video.followerCount > 0 && `${formatCompactNumber(video.followerCount)} ${video.platform === "youtube" ? "subscribers" : "followers"}`, postedOn].filter(Boolean).join(", ")}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="vs-edge fixed right-4 top-4 z-10 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full! text-heading md:static">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div role="tablist" aria-label="Video details" className="flex shrink-0 gap-6 border-b border-(--vs-line-soft) px-5 sm:px-6">
            {tabs.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className="vs-line-tab cursor-pointer">
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex-1 px-5 py-5 [scrollbar-width:thin] sm:px-6 md:overflow-y-auto">
            {tab === "overview" && (
              <div className="flex flex-col gap-3">
                <div className="pb-2">
                  <p className="text-[19px] font-semibold leading-[1.35] tracking-[-0.02em] text-pretty text-heading">{caption}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-[8px] bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary dark:bg-primary/25 dark:text-[#9db4ff]">{video.niche}</span>
                    {caption !== video.title &&
                      hashtags.map((tag) => (
                        <span key={tag} className="rounded-[8px] bg-(--vs-grey) px-2.5 py-1 text-xs font-medium text-subtle">
                          #{tag}
                        </span>
                      ))}
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-2">
                  {stats.map((stat) => (
                    <div key={stat.label} className="rounded-[16px] bg-(--vs-grey) px-4 py-3.5">
                      <dt className="text-[13px] text-subtle">{stat.label}</dt>
                      <dd className="mt-1 text-[26px] font-semibold leading-8 tracking-[-0.03em] tabular-nums text-heading" title={stat.value.toLocaleString()}>
                        {formatCompactNumber(stat.value)}
                      </dd>
                    </div>
                  ))}
                </dl>

                <section aria-label="Outlier score" className={BLOCK}>
                  {insightsError ? (
                    <p className="py-2 text-sm text-subtle">Couldn&apos;t load outlier stats.</p>
                  ) : insights ? (
                    <>
                      <div className="flex items-end justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-heading">Outlier score</p>
                          <p className="mt-0.5 text-xs leading-4 text-subtle">
                            {insights.creator.basis === "peer_videos"
                              ? `Views vs their other ${insights.creator.sampleSize} cached video${insights.creator.sampleSize === 1 ? "" : "s"}`
                              : "Views vs followers. No other cached videos to compare"}
                          </p>
                        </div>
                        <p className="shrink-0 text-[44px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-primary dark:text-[#7d9bff]">{insights.creator.viewsVsReach.toFixed(1)}×</p>
                      </div>
                      <div className="my-4 h-px bg-(--vs-line)" />
                      <div className="flex flex-col gap-4">
                        <InsightRow label="Outlier index" detail={`Engagement percentile in ${video.niche}`} value={`${insights.outlierIndex}%`} barWidth={insights.outlierIndex} />
                        <InsightRow
                          label="Vs niche average"
                          detail={`${video.niche} average ${formatCompactNumber(insights.niche.avgViews)} views`}
                          value={`${insights.niche.viewsVsAvg.toFixed(1)}×`}
                          barWidth={xBarWidth(insights.niche.viewsVsAvg)}
                        />
                        <InsightRow
                          label="Niche percentile"
                          detail={`#${insights.niche.rank} of ${insights.niche.totalVideos} cached`}
                          value={`Top ${insights.niche.percentileTop}%`}
                          barWidth={100 - insights.niche.percentileTop}
                        />
                        <InsightRow
                          label="Engagement rate"
                          detail={`${insights.niche.engagementVsAvg.toFixed(2)}× the ${video.niche} average`}
                          value={`${(insights.engagementRate * 100).toFixed(1)}%`}
                          barWidth={xBarWidth(insights.niche.engagementVsAvg, 3)}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-5 py-1">
                      <div className="flex items-end justify-between">
                        <Skeleton className="h-4 w-28 rounded-full" />
                        <Skeleton className="h-10 w-24 rounded-[10px]" />
                      </div>
                      {[0, 1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-7 w-full rounded-[8px]" />
                      ))}
                    </div>
                  )}
                </section>
                <p className="text-xs text-subtle">From our latest scrape. The live video has the current numbers.</p>
              </div>
            )}

            {tab === "ideas" && (
              <div className="flex flex-col gap-3">
                <div className={BLOCK}>
                  <p className="text-base font-semibold tracking-[-0.02em] text-heading">Four new concepts for this niche</p>
                  <p className="mt-1 text-sm leading-5 text-subtle">Each with a hook, audience, production notes and hashtags.</p>
                  <button type="button" onClick={handleGenerateIdeas} disabled={ideasLoading} className={cn(PRIMARY_BUTTON, "mt-4 w-full")}>
                    {ideasLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lightbulb className="h-4 w-4" />}
                    {ideasLoading ? "Generating…" : ideasResult ? "Regenerate ideas" : "Generate ideas"}
                  </button>
                  {ideasError && <p className="mt-3 text-[13px] text-danger">{ideasError}</p>}
                </div>

                {ideasResult?.ideas.map((idea, i) => (
                  <article key={i} className={BLOCK}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-base font-semibold leading-6 tracking-[-0.02em] text-heading">
                        {idea.title} {idea.emoji}
                      </p>
                      <button type="button" onClick={() => handleCopyIdea(idea, i)} aria-label="Copy idea" title="Copy idea" className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-subtle transition-colors hover:bg-heading/10 hover:text-heading">
                        {copiedIdeaIndex === i ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-body">{idea.description}</p>
                    <dl className="mt-4 flex flex-col gap-3 text-sm">
                      <div>
                        <dt className="font-semibold text-heading">Target audience</dt>
                        <dd className="mt-0.5 leading-5 text-body">{idea.targetAudience}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-heading">Production notes</dt>
                        <dd>
                          <ul className="mt-1 list-disc space-y-1 pl-4 leading-5 text-body marker:text-subtle">
                            {idea.productionNotes.map((note, j) => (
                              <li key={j}>{note}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-3 flex flex-wrap gap-x-2 gap-y-0.5 text-[13px] text-primary dark:text-[#7d9bff]">
                      {idea.hashtags.map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                    </p>
                    <Link href={`/scripts?idea=${encodeURIComponent(formatIdeaAsText(idea))}`} className="vs-btn-white mt-4 flex h-11 w-full items-center justify-center gap-2 text-sm font-semibold">
                      <FileText className="h-4 w-4" />
                      Generate script
                    </Link>
                  </article>
                ))}
              </div>
            )}

            {tab === "similar" && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                {related.map((v) => (
                  <TrendingVideoCard key={v.id} video={v} onOpen={onSelectVideo} />
                ))}
              </div>
            )}
          </div>

          <div className="sticky bottom-0 flex shrink-0 gap-2 border-t border-(--vs-line-soft) bg-(--vs-panel) p-4 sm:px-6">
            <a href={video.videoUrl} target="_blank" rel="noopener noreferrer" className={cn(PRIMARY_BUTTON, "flex-1 whitespace-nowrap")}>
              Watch on {platformLabel}
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <button type="button" onClick={() => toggleSave(video)} aria-pressed={saved} className={SECONDARY_BUTTON}>
              <Heart className={cn("h-4 w-4", saved && "fill-[#e5264b] text-[#e5264b]")} />
              {saved ? "Saved" : "Save"}
            </button>
            {profileUrl && (
              <a href={profileUrl} target="_blank" rel="noopener noreferrer" className={cn(SECONDARY_BUTTON, "hidden sm:inline-flex")}>
                Profile
              </a>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
