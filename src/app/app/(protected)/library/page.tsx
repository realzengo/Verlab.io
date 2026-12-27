"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import useSWR, { mutate as globalMutate } from "swr";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlignLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  ImageIcon,
  Info,
  type LucideIcon,
  Mic2,
  MoreHorizontal,
  Pause,
  Play,
  Trash2,
  X,
} from "lucide-react";
import { setBendSaved } from "@/lib/api/niche-bend";
import type { LibraryAsset, LibraryAssetType } from "@/lib/types";
import { cn, downloadBlob, formatBytes, formatRelativeTime } from "@/lib/utils";
import { exportSegmentsAsWav } from "@/lib/client/audio-export";
import { Masonry, PillTabs, QuietSelect } from "@/components/studio/Gallery";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

function voiceoverSegmentUrl(generationId: string, index: number): string {
  return `/api/generate-voiceover/${generationId}/segments/${index}`;
}

function formatSeconds(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Stitched voiceover segments aren't decoded client-side, so there's no real
// amplitude data to draw -- this renders a stable, per-asset "waveform" look
// (seeded off the generation id, so it doesn't reshuffle on re-render) rather
// than a flat progress bar. A light moving-average pass turns raw noise into
// something that reads as a natural envelope instead of static.
function generateWaveform(seed: string, count: number): number[] {
  let state = 0;
  for (let i = 0; i < seed.length; i++) {
    state = (state * 31 + seed.charCodeAt(i)) >>> 0;
  }
  if (state === 0) state = 1;
  function next(): number {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967295;
  }
  const raw = Array.from({ length: count }, () => 0.18 + next() * 0.82);
  return raw.map((value, i) => {
    const neighbors = [raw[i - 1], value, raw[i + 1]].filter((v): v is number => v !== undefined);
    return neighbors.reduce((sum, v) => sum + v, 0) / neighbors.length;
  });
}

async function fetchVoiceoverSegmentDurations(generationId: string): Promise<number[]> {
  const response = await fetch(`/api/generate-voiceover?id=${generationId}`);
  const data = await response.json().catch(() => null);
  const segments: { durationSeconds?: number }[] = data?.generations?.[0]?.segments ?? [];
  return segments.map((segment) => segment.durationSeconds ?? 0);
}

// Every tab x sort combination /api/library?type=...&sort=... gets its own
// cache entry, so a delete has to patch all of them (not just whichever's
// currently visible) or a stale copy of the deleted asset reappears the
// moment the user switches to a tab that still has the old cached array.
function removeAssetFromLibraryCache(assetId: string) {
  globalMutate(
    (key) => typeof key === "string" && key.startsWith("/api/library?"),
    (data: { assets: LibraryAsset[] } | undefined) =>
      data ? { assets: data.assets.filter((asset) => asset.id !== assetId) } : data,
    { revalidate: false }
  );
}

type TabValue = "all" | "image" | "video" | "sop" | "voiceover";

const TABS: { value: TabValue; label: string }[] = [
  { value: "all", label: "All" },
  { value: "image", label: "Images" },
  { value: "video", label: "Video" },
  { value: "voiceover", label: "Voiceovers" },
];

// Type is said once: the tabs filter by it, and on a tile only the non-image
// kinds carry a tag (a picture already reads as a picture).
const TYPE_META: Record<LibraryAssetType, { label: string; icon: LucideIcon }> = {
  image: { label: "Image", icon: ImageIcon },
  video: { label: "Video", icon: Film },
  sop: { label: "SOP", icon: FileText },
  voiceover: { label: "Voiceover", icon: Mic2 },
};

type Sort = "newest" | "oldest";

const SORT_OPTIONS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Last updated" },
  { value: "oldest", label: "Oldest first" },
];

// Pixel widths passed to /api/library/image/.../route.ts?w=, which resizes
// server-side (via sharp) and returns webp. That route requires a Supabase
// session, so it can't be routed through next/image's built-in optimizer --
// the optimizer's internal fetch doesn't forward cookies, which 401s and
// renders as a broken image. Sized generously for high-DPI screens.
const GRID_THUMB_WIDTH = 480;
const PREVIEW_THUMB_WIDTH = 1600;

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

function AssetPlaceholder({ type }: { type: LibraryAssetType }) {
  const Icon = TYPE_META[type].icon;
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <Icon className="h-6 w-6 text-subtle" aria-hidden="true" />
    </div>
  );
}

// Voiceover generations have no visual source (no thumbnailUrl, no fileUrl
// to snapshot), so the tile draws a per-asset waveform silhouette instead --
// same seeded generator as VoiceoverPreviewPlayer's, so a given voiceover
// looks the same in the grid as in the preview. Drawn in quiet ink on the
// tile's neutral ground so it sits with the image tiles around it.
function VoiceoverThumbnail({ asset }: { asset: LibraryAsset }) {
  const bars = useMemo(() => generateWaveform(asset.id, 30), [asset.id]);
  return (
    <div className="flex aspect-[4/3] w-full flex-col justify-between p-3 pb-12 sm:p-4 sm:pb-14">
      <p className="line-clamp-2 pr-8 text-left text-[13px] leading-[18px] font-medium text-heading sm:text-sm sm:leading-5">{asset.title}</p>
      <div className="flex h-[46%] w-full items-center gap-[2px] overflow-hidden sm:gap-[3px]">
        {bars.map((value, i) => (
          <span
            key={i}
            className="min-w-px flex-1 rounded-full bg-[linear-gradient(rgb(11,94,214),rgb(42,147,255))]"
            style={{ height: `${16 + value * 84}%` }}
          />
        ))}
      </div>
    </div>
  );
}

// Proportions learned once stay known, so a tile keeps its height when it
// comes back and the columns don't jump.
const RATIOS = new Map<string, number>();

function VideoThumbnail({ src }: { src: string }) {
  // Every card in the grid used to mount its <video> (and start fetching)
  // the moment it rendered, so a page full of videos fired that many
  // concurrent requests through the proxied /api/library/video/[id] route
  // (auth check + DB read + Supabase signed-URL mint + stream) all at once --
  // that pile-up is what made the grid feel slow to paint. Deferring the
  // `src` until the card is actually near the viewport spreads those
  // requests out instead of firing them all on mount.
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [ratio, setRatio] = useState(() => RATIOS.get(src) ?? 9 / 16);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="relative w-full" style={{ aspectRatio: ratio }}>
      {shouldLoad ? (
        <video
          src={src}
          muted
          loop
          playsInline
          preload="metadata"
          onLoadedMetadata={(event) => {
            const { videoWidth, videoHeight } = event.currentTarget;
            if (!videoWidth || !videoHeight) return;
            RATIOS.set(src, videoWidth / videoHeight);
            setRatio(videoWidth / videoHeight);
          }}
          onMouseEnter={(event) => void event.currentTarget.play().catch(() => {})}
          onMouseLeave={(event) => event.currentTarget.pause()}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <AssetPlaceholder type="video" />
      )}
    </div>
  );
}

function ImageThumbnail({ src, alt }: { src: string; alt: string }) {
  const [ratio, setRatio] = useState(() => RATIOS.get(src) ?? 4 / 5);
  return (
    <div className="relative w-full" style={{ aspectRatio: ratio }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-resized by our own route (own-origin) or a small third-party avatar (SOP) */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          if (!naturalWidth || !naturalHeight) return;
          RATIOS.set(src, naturalWidth / naturalHeight);
          setRatio(naturalWidth / naturalHeight);
        }}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

function assetImageUrl(asset: LibraryAsset, width: number): string | null {
  if (!asset.thumbnailUrl) return null;
  // Our own /api/library/image/... route resizes server-side when a `w`
  // param is given, so the grid never pulls the full-resolution original.
  // Third-party avatar URLs (SOPs) aren't ours to resize, so those load
  // as-is -- they're already small.
  return asset.thumbnailUrl.startsWith("/api/")
    ? `${asset.thumbnailUrl}${asset.thumbnailUrl.includes("?") ? "&" : "?"}w=${width}`
    : asset.thumbnailUrl;
}

/** What the delete dialog shows on top: the picture or the running video. */
function deletePreviewFor(asset: LibraryAsset | null | undefined): ReactNode {
  if (!asset) return null;
  if (asset.type === "video") return asset.fileUrl ? <video src={asset.fileUrl} autoPlay muted loop playsInline /> : null;
  const src = asset.type === "image" ? assetImageUrl(asset, GRID_THUMB_WIDTH) : null;
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" /> : null;
}

function AssetThumbnail({ asset }: { asset: LibraryAsset }) {
  if (asset.type === "video" && asset.fileUrl) return <VideoThumbnail src={asset.fileUrl} />;
  if (asset.type === "voiceover") return <VoiceoverThumbnail asset={asset} />;
  const src = assetImageUrl(asset, GRID_THUMB_WIDTH);
  if (src) return <ImageThumbnail src={src} alt={asset.title} />;
  return (
    <div className="relative aspect-square w-full">
      <AssetPlaceholder type={asset.type} />
    </div>
  );
}

// Voiceover generations don't store one stitched audio file (segments are
// stitched client-side, see exportSegmentsAsWav) -- so previewing one plays
// its segments back to back through a single hidden <audio> element,
// advancing on `ended`, same sequencing approach as VoiceoverGenerator's
// playSequenceFrom/handleAudioEnded.
const WAVEFORM_BAR_COUNT = 48;

function VoiceoverPreviewPlayer({ asset }: { asset: LibraryAsset }) {
  const generationId = useMemo(() => asset.id.replace(/^voiceover-/, ""), [asset.id]);
  const waveform = useMemo(() => generateWaveform(generationId, WAVEFORM_BAR_COUNT), [generationId]);
  const [durations, setDurations] = useState<number[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveformRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The library page keys this component on previewAsset.id (see the
    // preview modal below), so switching voiceovers remounts it fresh --
    // no manual state reset needed here, just the fetch.
    let cancelled = false;
    fetchVoiceoverSegmentDurations(generationId)
      .then((values) => {
        if (cancelled) return;
        if (values.length === 0) {
          setLoadError(true);
          return;
        }
        setDurations(values);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [generationId]);

  const totalDuration = durations?.reduce((sum, value) => sum + value, 0) ?? 0;
  const progress = totalDuration > 0 ? Math.min(1, currentTime / totalDuration) : 0;

  function playFrom(index: number) {
    if (!audioRef.current || !durations || index >= durations.length) return;
    audioRef.current.src = voiceoverSegmentUrl(generationId, index);
    setPlayingIndex(index);
    setIsPlaying(true);
    void audioRef.current.play();
  }

  function togglePlayPause() {
    if (!audioRef.current || !durations) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }
    if (playingIndex !== null) {
      setIsPlaying(true);
      void audioRef.current.play();
      return;
    }
    playFrom(0);
  }

  function handleEnded() {
    if (playingIndex === null || !durations) return;
    const nextIndex = playingIndex + 1;
    if (nextIndex < durations.length) {
      playFrom(nextIndex);
    } else {
      setIsPlaying(false);
      setPlayingIndex(null);
      setCurrentTime(0);
    }
  }

  function handleTimeUpdate() {
    if (!audioRef.current || !durations || playingIndex === null) return;
    const priorDuration = durations.slice(0, playingIndex).reduce((sum, value) => sum + value, 0);
    setCurrentTime(priorDuration + audioRef.current.currentTime);
  }

  // Segments are separate files, so seeking has to land on the right one --
  // walk the cumulative durations to find which segment `target` falls in,
  // switch to it if needed, then wait for its metadata to load before
  // jumping to the in-segment offset (setting currentTime before a new src
  // has loaded is a no-op in most browsers).
  function seekToFraction(fraction: number) {
    if (!durations || !audioRef.current || totalDuration <= 0) return;
    const target = Math.min(totalDuration - 0.05, Math.max(0, fraction * totalDuration));
    const audio = audioRef.current;
    let elapsed = 0;
    for (let index = 0; index < durations.length; index++) {
      const segmentEnd = elapsed + durations[index];
      if (target < segmentEnd || index === durations.length - 1) {
        const offset = Math.max(0, target - elapsed);
        setCurrentTime(target);
        if (playingIndex !== index) {
          setPlayingIndex(index);
          audio.src = voiceoverSegmentUrl(generationId, index);
          const onLoaded = () => {
            audio.currentTime = offset;
            audio.removeEventListener("loadedmetadata", onLoaded);
          };
          audio.addEventListener("loadedmetadata", onLoaded);
        } else {
          audio.currentTime = offset;
        }
        if (isPlaying) void audio.play();
        return;
      }
      elapsed = segmentEnd;
    }
  }

  function handleWaveformClick(event: React.MouseEvent<HTMLDivElement>) {
    if (!durations || !waveformRef.current) return;
    const rect = waveformRef.current.getBoundingClientRect();
    seekToFraction((event.clientX - rect.left) / rect.width);
  }

  function handleWaveformKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!durations || totalDuration <= 0) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      seekToFraction((currentTime + 5) / totalDuration);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      seekToFraction((currentTime - 5) / totalDuration);
    }
  }

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-6 py-4">
      <audio ref={audioRef} onEnded={handleEnded} onTimeUpdate={handleTimeUpdate} className="hidden" />

      <button
        type="button"
        onClick={togglePlayPause}
        disabled={!durations}
        aria-label={isPlaying ? "Pause" : "Play"}
        className="flex h-14 w-14 shrink-0 items-center justify-center vs-btn focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 active:scale-[0.97] disabled:opacity-40"
      >
        {isPlaying ? (
          <Pause className="h-5 w-5" fill="currentColor" aria-hidden="true" />
        ) : (
          <Play className="h-5 w-5 translate-x-0.5" fill="currentColor" aria-hidden="true" />
        )}
      </button>

      <div className="flex w-full flex-col gap-2">
        <div
          ref={waveformRef}
          onClick={handleWaveformClick}
          onKeyDown={handleWaveformKeyDown}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(totalDuration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={durations ? 0 : -1}
          className={cn(
            "flex h-14 w-full items-center gap-[3px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
            durations ? "cursor-pointer" : "cursor-default"
          )}
        >
          {waveform.map((height, index) => {
            const filled = durations !== null && index / (waveform.length - 1) <= progress;
            return (
              <span
                key={index}
                className={cn(
                  "min-w-[2px] flex-1 rounded-full transition-colors duration-150",
                  filled ? "bg-primary" : "bg-heading/15"
                )}
                style={{ height: `${12 + height * 88}%` }}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between text-xs font-medium tabular-nums text-subtle">
          <span>{formatSeconds(currentTime)}</span>
          <span>{durations ? formatSeconds(totalDuration) : "--:--"}</span>
        </div>
      </div>

      {loadError && <p className="text-xs font-medium text-danger">Could not load this voiceover&rsquo;s audio.</p>}
    </div>
  );
}

const MENU_PANEL = "vs-pop vs-pop-in rounded-2xl absolute top-full right-0 z-20 mt-1.5 p-1.5";

const MENU_ROW =
  "flex w-full cursor-pointer items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13px] transition-colors";

// One tile of the wall: the media's own shape, nothing around it.
const TILE =
  "relative block w-full cursor-pointer overflow-hidden rounded-[10px] bg-(--vs-track) after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-black/[0.06] after:transition-colors after:duration-200 after:ring-inset group-hover:after:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 dark:after:ring-white/[0.08]";

function EmptyFan() {
  return (
    <div aria-hidden="true" className="relative h-28 w-40">
      {[-14, 0, 14].map((angle, i) => (
        <span
          key={angle}
          className="vs-viewer absolute top-1 left-1/2 flex h-24 w-20 items-center justify-center rounded-2xl! bg-(--vs-grey)!"
          style={{ transform: `translateX(calc(-50% + ${(i - 1) * 38}px)) translateY(${i === 1 ? -6 : 4}px) rotate(${angle}deg)`, zIndex: i === 1 ? 1 : 0 }}
        >
          {i === 0 ? <ImageIcon className="h-5 w-5 text-subtle" /> : i === 1 ? <Film className="h-6 w-6 text-heading" /> : <Mic2 className="h-5 w-5 text-subtle" />}
        </span>
      ))}
    </div>
  );
}

function PreviewDetails({ asset, onClose }: { asset: LibraryAsset; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const { label, icon: TypeIcon } = TYPE_META[asset.type];
  const rows: [string, string][] = [
    ["Type", label],
    ...(asset.category ? ([["Category", asset.category]] as [string, string][]) : []),
    ...(asset.sizeBytes != null ? ([["Size", formatBytes(asset.sizeBytes)]] as [string, string][]) : []),
    ["Created", new Date(asset.createdAt).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })],
  ];

  return (
    <>
      <header className="flex items-center gap-2.5 p-1">
        <span className="vs-tile h-10 w-10 rounded-full!">
          <TypeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-5 font-medium text-heading">{label}</p>
          <p className="text-xs leading-4 text-subtle">{formatRelativeTime(asset.createdAt)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          autoFocus
          className="vs-tile h-9 w-9 cursor-pointer rounded-full! transition-colors outline-none hover:bg-(--vs-grey-hover)! focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <div className="vs-group flex flex-col gap-2 p-2">
        <div className="flex h-8 items-center gap-2 px-1.5">
          <AlignLeft className="h-4 w-4 text-subtle" aria-hidden="true" />
          <span className="vs-label flex-1">{asset.type === "voiceover" ? "Title" : "Prompt"}</span>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(asset.title).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              });
            }}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-(--vs-line) px-2 text-xs font-medium text-heading transition-colors hover:bg-(--vs-fill-hover)"
          >
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="vs-inner max-h-52 overflow-y-auto p-3 text-sm leading-5 whitespace-pre-line text-heading">{asset.title}</p>

        <div className="flex h-8 items-center gap-2 px-1.5">
          <Info className="h-4 w-4 text-subtle" aria-hidden="true" />
          <span className="vs-label">Details</span>
        </div>
        <dl className="vs-inner flex flex-col gap-1.5 p-3 text-sm leading-5">
          {rows.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-4">
              <dt className="shrink-0 text-subtle">{name}</dt>
              <dd className="min-w-0 truncate text-right text-heading">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}

const EMPTY_TITLE: Record<TabValue, string> = {
  all: "Nothing here yet",
  image: "No images yet",
  video: "No videos yet",
  sop: "No SOPs yet",
  voiceover: "No voiceovers yet",
};

export default function LibraryPage() {
  const [activeTab, setActiveTab] = useState<TabValue>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [category, setCategory] = useState("all");
  const [previewAsset, setPreviewAsset] = useState<LibraryAsset | null>(null);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  // document.body isn't available during SSR -- only portal the preview
  // modal once mounted (same guard as UpgradeModal.tsx).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { data: libraryData, error: libraryError, isValidating: libraryRetrying, mutate: retryLibrary } = useSWR<{ assets: LibraryAsset[] }>(
    `/api/library?type=${activeTab}&sort=${sort}`
  );
  const assets = libraryData?.assets ?? null;
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const loadFailed = Boolean(libraryError) && assets === null;
  const error = deleteError ?? (libraryError && !loadFailed ? "Couldn't refresh your library." : null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (openMenuId && actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [openMenuId]);

  useEffect(() => {
    if (!previewAsset) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && pendingDeleteId === null) setPreviewAsset(null);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [previewAsset, pendingDeleteId]);

  const categories = useMemo(() => {
    if (!assets) return [];
    return Array.from(new Set(assets.map((asset) => asset.category).filter(Boolean))).sort();
  }, [assets]);

  const visibleAssets = useMemo(() => {
    if (!assets) return null;
    return category === "all" ? assets : assets.filter((asset) => asset.category === category);
  }, [assets, category]);

  async function handleDeleteAsset(asset: LibraryAsset) {
    setDeleteError(null);
    setOpenMenuId(null);
    // Optimistic: remove from every cached tab immediately, then roll back
    // (by revalidating) if the delete turns out not to have happened.
    removeAssetFromLibraryCache(asset.id);
    setPreviewAsset((prev) => (prev?.id === asset.id ? null : prev));
    try {
      if (asset.type === "sop") {
        const jobId = asset.id.replace(/^sop-/, "");
        await setBendSaved(jobId, false);
      } else if (asset.type === "voiceover") {
        const generationId = asset.id.replace(/^voiceover-/, "");
        const response = await fetch(`/api/generate-voiceover?id=${generationId}`, { method: "DELETE" });
        if (!response.ok) throw new Error();
      } else {
        // id is `image-${dbId}-${index}` -- dbId itself may contain dashes
        // (it's a uuid), so only the trailing `-<digits>` is the index.
        const match = asset.id.match(/^image-(.+)-(\d+)$/);
        if (!match) throw new Error();
        const [, dbId, index] = match;
        const response = await fetch(`/api/library/image/${dbId}/${index}`, { method: "DELETE" });
        if (!response.ok) throw new Error();
      }
    } catch {
      setDeleteError("Could not delete. Try again.");
      globalMutate((key) => typeof key === "string" && key.startsWith("/api/library?"));
    }
  }

  async function handleDownloadVoiceover(asset: LibraryAsset) {
    const generationId = asset.id.replace(/^voiceover-/, "");
    try {
      const durations = await fetchVoiceoverSegmentDurations(generationId);
      if (durations.length === 0) throw new Error();
      const urls = durations.map((_, index) => voiceoverSegmentUrl(generationId, index));
      const blob = await exportSegmentsAsWav(urls);
      const slug = asset.title.trim().slice(0, 40).replace(/\s+/g, "-").toLowerCase() || "voiceover";
      downloadBlob(blob, `${slug}.wav`);
    } catch {
      setDeleteError("Could not download audio. Try again.");
    }
    setOpenMenuId(null);
  }

  function handleDownload(asset: LibraryAsset) {
    if (asset.type === "voiceover") {
      void handleDownloadVoiceover(asset);
      return;
    }
    // Images only ever populate thumbnailUrl (see /api/library) -- fall
    // back to it here. It's a same-origin /api/library/image/... URL that
    // serves the actual bytes with a Content-Disposition filename, not a
    // data URL, so a plain anchor click is enough to trigger the download.
    const url = asset.fileUrl ?? (asset.type === "image" ? asset.thumbnailUrl : null);
    if (!url) return;
    if (url.startsWith("data:")) {
      const extension = url.slice(5, url.indexOf(";")).split("/")[1] ?? "jpg";
      const slug = asset.title.trim().slice(0, 40).replace(/\s+/g, "-") || "image";
      downloadDataUrl(url, `${slug}.${extension}`);
    } else if (asset.type === "image" || asset.type === "video") {
      // Both routes support ?download=1 to set a Content-Disposition
      // filename, same as the image route's own download handling above.
      const link = document.createElement("a");
      link.href = `${url}${url.includes("?") ? "&" : "?"}download=1`;
      link.click();
    } else {
      window.open(url, "_blank");
    }
    setOpenMenuId(null);
  }

  const pendingAsset = pendingDeleteId === null ? null : (assets?.find((asset) => asset.id === pendingDeleteId) ?? previewAsset);

  return (
    <div className="flex flex-col gap-5 pt-1">
      <header>
        <h1 className="vs-title text-[28px] leading-none text-heading sm:text-[40px]">Library</h1>
        <p className="mt-1.5 text-sm text-subtle">Every image, video and voiceover you&rsquo;ve generated, in one place.</p>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <PillTabs
          label="Type"
          tabs={TABS}
          value={activeTab}
          onChange={(value) => {
            setActiveTab(value);
            // Categories come from the tab's own assets, so a pick from
            // the previous tab may not exist in this one.
            setCategory("all");
          }}
        />
        <div className="-mr-2 flex items-center gap-1 max-sm:-ml-2">
          <QuietSelect
            label="Category"
            value={category}
            onChange={setCategory}
            options={[{ value: "all", label: "All categories" }, ...categories.map((value) => ({ value, label: value }))]}
          />
          <QuietSelect label="Sort" value={sort} onChange={setSort} options={SORT_OPTIONS} />
          {visibleAssets && visibleAssets.length > 0 && (
            <span className="mr-2 ml-auto whitespace-nowrap text-sm tabular-nums max-[350px]:hidden text-subtle sm:order-first sm:mr-2">
              {visibleAssets.length} {visibleAssets.length === 1 ? "item" : "items"}
            </span>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      {loadFailed ? (
        <div className="vs-group flex flex-col items-center rounded-[20px]! px-6 py-16 text-center">
          <p className="vs-title text-lg text-heading">Your library didn&apos;t load</p>
          <p className="mt-1.5 text-balance text-sm text-subtle">Nothing is lost. Check your connection and try again.</p>
          <button type="button" disabled={libraryRetrying} onClick={() => void retryLibrary()} className="vs-btn mt-6 h-10 px-5 text-sm">
            {libraryRetrying ? "Trying…" : "Try again"}
          </button>
        </div>
      ) : visibleAssets === null ? (
        <Masonry>
          {Array.from({ length: 15 }, (_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="w-full animate-pulse rounded-[10px] bg-(--vs-track)"
              style={{ aspectRatio: [3 / 4, 16 / 9, 9 / 16, 1, 4 / 5][(i * 3 + Math.floor(i / 5)) % 5] }}
            />
          ))}
        </Masonry>
      ) : visibleAssets.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <EmptyFan />
          <p className="vs-title mt-7 text-xl text-heading">{EMPTY_TITLE[activeTab]}</p>
          <p className="mt-1.5 text-sm text-subtle">What you generate with the tools shows up here.</p>
          <Link href="/tools" className="vs-btn mt-6 h-10 px-5 text-sm">
            Browse tools
          </Link>
        </div>
      ) : (
        <Masonry>
          {visibleAssets.map((asset) => {
            const { label, icon: TypeIcon } = TYPE_META[asset.type];
            return (
              <div key={asset.id} className={cn("group relative min-w-0", openMenuId === asset.id && "z-30")}>
                {asset.type === "sop" ? (
                  <Link href={asset.fileUrl ?? "#"} aria-label={`Open ${asset.title}`} className={TILE}>
                    <AssetThumbnail asset={asset} />
                  </Link>
                ) : (
                  <button type="button" onClick={() => setPreviewAsset(asset)} aria-label={`Preview ${asset.title}`} className={TILE}>
                    <AssetThumbnail asset={asset} />
                  </button>
                )}

                {/* The mark stays; its name slides out of it on hover. */}
                <span className="vs-plate pointer-events-none absolute bottom-2 left-2 flex h-7 max-w-[calc(100%-1rem)] items-center rounded-full text-xs font-medium">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                    <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="grid min-w-0 grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-out group-focus-within:grid-cols-[1fr] group-hover:grid-cols-[1fr]">
                    <span className="overflow-hidden">
                      <span className="block truncate pr-3">
                        {asset.type === "voiceover" ? label : asset.title} · {formatRelativeTime(asset.createdAt)}
                      </span>
                    </span>
                  </span>
                </span>

                <div className="absolute top-2 right-2">
                    <button
                      type="button"
                      onClick={() => setOpenMenuId((prev) => (prev === asset.id ? null : asset.id))}
                      aria-label="Asset actions"
                      aria-haspopup="menu"
                      aria-expanded={openMenuId === asset.id}
                      className={cn(
                        "vs-plate flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-opacity duration-200 hover:bg-black focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100",
                        openMenuId === asset.id && "opacity-100!"
                      )}
                    >
                      <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {openMenuId === asset.id && (
                      <div ref={actionMenuRef} className={cn(MENU_PANEL, "w-40 nest-r-12 nest-b-1 nest-p-1")}>
                        {asset.type === "sop" ? (
                          <Link
                            href={asset.fileUrl ?? "#"}
                            onClick={() => setOpenMenuId(null)}
                            className={cn(MENU_ROW, "text-body hover:bg-(--app-fill) hover:text-heading")}
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            Open
                          </Link>
                        ) : (
                          <>
                            {asset.type === "voiceover" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setPreviewAsset(asset);
                                }}
                                className={cn(MENU_ROW, "text-body hover:bg-(--app-fill) hover:text-heading")}
                              >
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                Play
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDownload(asset)}
                              className={cn(MENU_ROW, "text-body hover:bg-(--app-fill) hover:text-heading")}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              Download
                            </button>
                          </>
                        )}
                        <div className="mx-1 my-1 h-px bg-hairline" />
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setPendingDeleteId(asset.id);
                          }}
                          className={cn(MENU_ROW, "text-danger hover:bg-danger-tint")}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    )}
                </div>
              </div>
            );
          })}
        </Masonry>
      )}

      {/* Portaled to <body> so the fixed overlay always covers the full
          viewport (including the sidebar) -- AppShell's AuroraBackground
          wraps dashboard content in a positioned, z-indexed container that
          would otherwise create a stacking context and trap this modal
          below the sidebar (same fix as UpgradeModal.tsx). */}
      {mounted && createPortal(
      <AnimatePresence>
        {previewAsset && (
          <motion.div
            key="preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={previewAsset.title}
            onClick={() => setPreviewAsset(null)}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#e9eaed] p-2 lg:flex-row lg:overflow-hidden dark:bg-[#0a0a0b]"
          >
            <motion.div
              initial={{ scale: 0.98 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex min-h-[46vh] min-w-0 flex-1 items-center justify-center p-2 lg:min-h-0"
            >
              {previewAsset.type === "voiceover" ? (
                <div onClick={(event) => event.stopPropagation()} className="vs-viewer flex w-full max-w-lg justify-center p-8">
                  <VoiceoverPreviewPlayer key={previewAsset.id} asset={previewAsset} />
                </div>
              ) : previewAsset.type === "video" && previewAsset.fileUrl ? (
                <video
                  key={previewAsset.id}
                  src={previewAsset.fileUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  onClick={(event) => event.stopPropagation()}
                  className="max-h-[60vh] max-w-full rounded-[10px] lg:max-h-full"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- own session-guarded route, see GRID_THUMB_WIDTH
                <img
                  key={previewAsset.id}
                  src={assetImageUrl(previewAsset, PREVIEW_THUMB_WIDTH) ?? previewAsset.fileUrl ?? ""}
                  alt={previewAsset.title}
                  onClick={(event) => event.stopPropagation()}
                  className="max-h-[60vh] max-w-full rounded-[10px] object-contain lg:max-h-full"
                />
              )}
            </motion.div>

            <aside
              onClick={(event) => event.stopPropagation()}
              className="vs-viewer flex w-full shrink-0 flex-col gap-2 p-2 lg:w-[352px]"
            >
              <PreviewDetails key={previewAsset.id} asset={previewAsset} onClose={() => setPreviewAsset(null)} />
              <div className="mt-auto flex flex-col gap-2 p-2">
                <button
                  type="button"
                  onClick={() => handleDownload(previewAsset)}
                  className="vs-btn h-11 w-full text-sm"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download
                </button>
                <div className="flex gap-2">
                  {(previewAsset.fileUrl ?? previewAsset.thumbnailUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        const url = previewAsset.fileUrl ?? previewAsset.thumbnailUrl;
                        if (url) window.open(url, "_blank");
                      }}
                      className="vs-btn-glass h-10 flex-1 text-sm"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      View
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(previewAsset.id)}
                    className="vs-btn-glass h-10 flex-1 text-sm hover:text-danger!"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            </aside>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
      )}

      <ConfirmDialog
        isOpen={pendingDeleteId !== null}
        onClose={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingAsset) void handleDeleteAsset(pendingAsset);
        }}
        title={`Delete this ${pendingAsset?.type === "sop" ? "playbook" : (pendingAsset?.type ?? "file")}?`}
        description="It goes for good. This can't be undone."
        media={deletePreviewFor(pendingAsset)}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
