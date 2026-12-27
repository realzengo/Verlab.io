"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Loader2,
  Pause,
  Play,
} from "lucide-react";
import type { TranscriptLine, TranscriptRow } from "@/lib/types";
import { PillTabs } from "@/components/studio/Gallery";
import {
  TRANSCRIPT_PLATFORMS,
  TranscriptPlatformMark,
  displayUrl,
  formatCreated,
  formatDuration,
  splitCaption,
} from "@/components/transcripts/platform";
import { cn } from "@/lib/utils";

// referrerPolicy is a valid global HTML attribute (browsers apply it to
// <video>'s resource fetch), but React's VideoHTMLAttributes type omits it —
// spreading a separately-typed object sidesteps the excess-property check
// that a literal `referrerPolicy="no-referrer"` prop would trigger.
const VIDEO_REFERRER_POLICY: { referrerPolicy: React.HTMLAttributeReferrerPolicy } = {
  referrerPolicy: "no-referrer",
};

type ViewMode = "timed" | "text";

const VIEW_MODES: { value: ViewMode; label: string }[] = [
  { value: "timed", label: "Timed" },
  { value: "text", label: "Text" },
];

// Timestamps come as "m:ss" or "h:mm:ss" -- convert to seconds for video.currentTime.
function timestampToSeconds(timestamp: string): number {
  const parts = timestamp.split(":").map((part) => Number(part) || 0);
  return parts.reduce((seconds, part) => seconds * 60 + part, 0);
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// Caption lines are fragments ("it looks past you. At dawn,"). For reading,
// they're flowed into paragraphs that close on a sentence end once they're
// long enough, or regardless once they run long.
const PARAGRAPH_SOFT_WORDS = 45;
const PARAGRAPH_HARD_WORDS = 90;

function toParagraphs(lines: TranscriptLine[]): number[][] {
  const paragraphs: number[][] = [];
  let current: number[] = [];
  let words = 0;
  lines.forEach((line, i) => {
    current.push(i);
    words += countWords(line.text);
    const endsSentence = /[.!?…]["'”’)]*$/.test(line.text.trim());
    if ((endsSentence && words >= PARAGRAPH_SOFT_WORDS) || words >= PARAGRAPH_HARD_WORDS) {
      paragraphs.push(current);
      current = [];
      words = 0;
    }
  });
  if (current.length) paragraphs.push(current);
  return paragraphs;
}

export function transcriptText(row: TranscriptRow, withTimestamps: boolean): string {
  return (row.lines ?? [])
    .map((line) => (withTimestamps ? `[${line.timestamp}] ${line.text}` : line.text))
    .join("\n");
}

function paragraphText(lines: TranscriptLine[]): string {
  return toParagraphs(lines)
    .map((paragraph) => paragraph.map((i) => lines[i].text.trim()).join(" "))
    .join("\n\n");
}

function useFlag(durationMs: number): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(timer.current ?? undefined), []);
  return [
    on,
    () => {
      setOn(true);
      clearTimeout(timer.current ?? undefined);
      timer.current = setTimeout(() => setOn(false), durationMs);
    },
  ];
}

// `plate` sits on the video stage, so it carries its own dark face.
function BackButton({ onBack, plate = false }: { onBack: () => void; plate?: boolean }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className={cn(
        "inline-flex h-9 w-fit cursor-pointer items-center gap-1.5 rounded-full pr-3.5 pl-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/60",
        plate ? "vs-plate hover:bg-black" : "bg-(--vs-grey) text-heading hover:bg-(--vs-grey-hover)"
      )}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      History
    </button>
  );
}

// Extracting, or failed: one centred message on the open page.
function StatusView({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="flex flex-col pt-1">
      <BackButton onBack={onBack} />
      <div className="mx-auto flex min-h-[60dvh] w-full max-w-lg flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

function Scrubber({
  current,
  duration,
  onSeek,
}: {
  current: number;
  duration: number;
  onSeek: (seconds: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const ratio = duration > 0 ? Math.min(1, current / duration) : 0;

  function seekFromPointer(clientX: number) {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || duration <= 0) return;
    onSeek(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * duration);
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(current)}
      aria-valuetext={`${formatDuration(current) ?? "0:00"} of ${formatDuration(duration) ?? "0:00"}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        seekFromPointer(event.clientX);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) seekFromPointer(event.clientX);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") onSeek(Math.min(duration, current + 5));
        if (event.key === "ArrowLeft") onSeek(Math.max(0, current - 5));
      }}
      className="group/scrub flex h-4 cursor-pointer touch-none items-center outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <div className="relative h-1 w-full rounded-full bg-white/25 transition-[height] duration-150 group-hover/scrub:h-1.5">
        <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

function Media({
  row,
  videoRef,
  playing,
  current,
  onPlayingChange,
  onTime,
  onSeek,
  onCoverError,
}: {
  row: TranscriptRow;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  playing: boolean;
  current: number | null;
  onPlayingChange: (playing: boolean) => void;
  onTime: (seconds: number) => void;
  onSeek: (seconds: number) => void;
  onCoverError: () => void;
}) {
  const [duration, setDuration] = useState(row.duration_seconds ?? 0);
  const started = current != null;

  return (
    <div className="group relative flex aspect-[9/16] h-full max-w-full items-center justify-center overflow-hidden rounded-[10px] bg-black">
      {row.video_url ? (
        <>
          <video
            ref={videoRef}
            src={row.video_url}
            poster={row.cover_url || undefined}
            playsInline
            onPlay={() => onPlayingChange(true)}
            onPause={() => onPlayingChange(false)}
            onLoadedMetadata={(event) => {
              if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration);
            }}
            onTimeUpdate={(event) => onTime(event.currentTarget.currentTime)}
            className="h-full w-full object-cover"
            {...VIDEO_REFERRER_POLICY}
          />
          <button
            type="button"
            onClick={() => {
              const el = videoRef.current;
              if (!el) return;
              if (el.paused) el.play().catch(() => {});
              else el.pause();
            }}
            aria-label={playing ? "Pause video" : "Play video"}
            className={cn(
              "absolute inset-0 flex items-center justify-center outline-none transition-opacity duration-200",
              playing ? "opacity-0 hover:opacity-100 focus-visible:opacity-100" : "bg-black/10 opacity-100"
            )}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95">
              {playing ? (
                <Pause className="h-5 w-5 fill-ink text-ink" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5 fill-ink text-ink" />
              )}
            </span>
          </button>

          {/* Scrim + scrubber: shown once playback has started, or on hover. */}
          <div
            className={cn(
              "absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-4 pb-3 pt-12 transition-opacity duration-200",
              started ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            )}
          >
            <Scrubber current={current ?? 0} duration={duration} onSeek={onSeek} />
            <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-white/85">
              <span>{formatDuration(current ?? 0) ?? "0:00"}</span>
              <span>{formatDuration(duration) ?? "--:--"}</span>
            </div>
          </div>
        </>
      ) : row.embed_url ? (
        <iframe
          src={row.embed_url}
          title={row.title ?? "Video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      ) : (
        <a href={row.source_url} target="_blank" rel="noopener noreferrer" className="group/cover relative h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={row.cover_url ?? ""}
            alt={row.title ?? "Video cover"}
            referrerPolicy="no-referrer"
            onError={onCoverError}
            decoding="async"
            className="h-full w-full object-cover"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition-colors group-hover/cover:bg-black/25">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95">
              <Play className="h-5 w-5 translate-x-0.5 fill-ink text-ink" />
            </span>
          </span>
        </a>
      )}
      <span className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] ring-1 ring-inset ring-black/10 dark:ring-white/10" />
    </div>
  );
}

export function TranscriptReader({ row, onBack }: { row: TranscriptRow; onBack: () => void }) {
  const [mode, setMode] = useState<ViewMode>("timed");
  const [copied, flagCopied] = useFlag(1500);
  const [downloaded, flagDownloaded] = useFlag(1500);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLElement | null)[]>([]);
  const prevActiveRef = useRef(-1);

  const lines = useMemo(() => row.lines ?? [], [row.lines]);
  const starts = useMemo(() => lines.map((line) => timestampToSeconds(line.timestamp)), [lines]);
  const paragraphs = useMemo(() => toParagraphs(lines), [lines]);
  const { title, tags } = useMemo(
    () => splitCaption(row.title ?? displayUrl(row.source_url)),
    [row.title, row.source_url]
  );
  const seekable = Boolean(row.video_url);

  const wordCount = useMemo(() => lines.reduce((sum, line) => sum + countWords(line.text), 0), [lines]);
  const duration = formatDuration(row.duration_seconds);
  const pace =
    row.duration_seconds && row.duration_seconds >= 10 && wordCount > 0
      ? Math.round(wordCount / (row.duration_seconds / 60))
      : null;

  // The line being spoken: the last one whose timestamp has passed. Only
  // tracked once the video has actually started, so nothing is lit at rest.
  let activeIndex = -1;
  if (currentTime != null) {
    for (let i = 0; i < starts.length && starts[i] <= currentTime; i++) activeIndex = i;
  }

  // Follow the spoken line while the video plays -- but only if the reader
  // was following along (the previous line was on screen), so scrolling
  // away to read ahead isn't yanked back.
  useEffect(() => {
    const el = lineRefs.current[activeIndex];
    const prev = lineRefs.current[prevActiveRef.current];
    prevActiveRef.current = activeIndex;
    if (!playing || !el) return;
    // On wide screens the lines scroll inside the panel, on phones the page does.
    const box = scrollRef.current;
    const inPanel = box != null && box.scrollHeight > box.clientHeight + 1;
    const top = inPanel ? box.getBoundingClientRect().top : 0;
    const bottom = inPanel ? box.getBoundingClientRect().bottom : window.innerHeight;
    const edge = inPanel ? 48 : 96;
    if (prev) {
      const rect = prev.getBoundingClientRect();
      if (rect.bottom <= top || rect.top >= bottom) return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top >= top + edge && rect.bottom <= bottom - edge) return;
    if (inPanel) {
      box.scrollTo({ top: box.scrollTop + rect.top - top - box.clientHeight / 2 + rect.height / 2, behavior: "smooth" });
    } else {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [activeIndex, playing]);

  // Copy and download follow the view: timestamped lines, or paragraphs.
  const exportText = mode === "timed" ? transcriptText(row, true) : paragraphText(lines);

  async function handleCopy() {
    if (!lines.length) return;
    await navigator.clipboard.writeText(exportText);
    flagCopied();
  }

  function handleDownload() {
    if (!lines.length) return;
    const blob = new Blob([exportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "transcript"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    flagDownloaded();
  }

  function seekTo(seconds: number) {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = seconds;
    setCurrentTime(seconds);
  }

  function playFrom(index: number) {
    seekTo(starts[index]);
    videoRef.current?.play().catch(() => {});
  }

  if (row.status === "queued" || row.status === "processing") {
    return (
      <StatusView onBack={onBack}>
        <Loader2 className="h-7 w-7 animate-spin text-heading" />
        <p className="vs-title mt-6 text-[28px] leading-none text-heading sm:text-[36px]">Extracting transcript</p>
        <p className="mt-3 max-w-full truncate text-sm text-subtle">{displayUrl(row.source_url)}</p>
      </StatusView>
    );
  }

  if (row.status === "failed") {
    return (
      <StatusView onBack={onBack}>
        <span className="vs-tile h-12 w-12 rounded-full!">
          <AlertTriangle className="h-5 w-5 text-danger" strokeWidth={1.75} />
        </span>
        <p className="vs-title mt-6 text-balance text-[28px] leading-none text-heading sm:text-[36px]">
          Couldn&apos;t extract this transcript
        </p>
        <p className="mt-3 max-w-sm text-sm text-subtle">{row.error_message || "Try a different link."}</p>
        <button type="button" onClick={onBack} className="vs-btn mt-6 h-10 px-5 text-sm">
          Try another link
        </button>
      </StatusView>
    );
  }

  // While the video plays, the spoken line stays bright and the rest step
  // back; paused or not started, everything reads at full contrast.
  const lineTone = (i: number) => (i === activeIndex || !playing ? "text-heading" : "text-subtle");

  const hasMedia = Boolean(row.video_url || row.embed_url || (row.cover_url && !coverFailed));
  const facts = [duration, wordCount ? `${wordCount.toLocaleString()} words` : null, pace ? `${pace} wpm` : null]
    .filter(Boolean)
    .join(" · ");

  const source = (
    <header className="flex items-center gap-2.5 p-1">
      <span className="vs-tile h-10 w-10 shrink-0 rounded-full!">
        <TranscriptPlatformMark platform={row.platform} className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm leading-5 font-medium text-heading">{TRANSCRIPT_PLATFORMS[row.platform].label}</p>
        <p className="truncate text-xs leading-4 text-subtle">{formatCreated(row.created_at)}</p>
      </div>
      <a
        href={row.source_url}
        target="_blank"
        rel="noopener noreferrer"
        className="vs-btn-glass h-9 shrink-0 px-3.5 text-[13px]"
      >
        Original
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </header>
  );

  const heading = (
    <>
      <h1
        className={cn(
          "text-balance font-semibold tracking-[-0.02em] text-heading",
          hasMedia ? "text-[20px] leading-[26px]" : "text-[26px] leading-8 sm:text-[32px] sm:leading-10"
        )}
      >
        {title}
      </h1>
      {facts && <p className="mt-1.5 text-[13px] tabular-nums text-subtle">{facts}</p>}
      {tags.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[13px] text-subtle">
          {tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </p>
      )}
    </>
  );

  const views = (
    <>
      <span className="vs-label">Transcript</span>
      <PillTabs label="View" tabs={VIEW_MODES} value={mode} onChange={setMode} />
    </>
  );

  const actions = (
    <>
      <button type="button" onClick={handleCopy} disabled={!lines.length} className="vs-btn h-11 flex-1 text-sm">
        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copied ? "Copied" : "Copy transcript"}
      </button>
      <button type="button" onClick={handleDownload} disabled={!lines.length} className="vs-btn-glass h-11 px-4 text-sm">
        {downloaded ? <Check className="h-4 w-4" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        .txt
      </button>
    </>
  );

  const text = lines.length === 0 ? (
      <p className="px-6 py-14 text-center text-[14px] text-subtle">No captions were found for this video</p>
    ) : mode === "timed" ? (
      <div className="flex flex-col">
        {lines.map((line, i) => {
          const active = i === activeIndex;
          return (
            <button
              key={i}
              ref={(node) => {
                lineRefs.current[i] = node;
              }}
              type="button"
              disabled={!seekable}
              onClick={() => playFrom(i)}
              className={cn(
                "group/line grid grid-cols-[44px_minmax(0,1fr)] gap-2 rounded-[10px] px-3 py-2 text-left outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 disabled:cursor-text",
                active ? "bg-heading/[0.09]" : seekable && "cursor-pointer hover:bg-heading/[0.05]"
              )}
            >
              <span
                className={cn(
                  "pt-[2px] text-[12px] leading-5 tabular-nums transition-colors duration-300",
                  active ? "text-primary" : "text-subtle",
                  seekable && "group-hover/line:text-primary"
                )}
              >
                {line.timestamp}
              </span>
              <span
                className={cn("select-text text-[15px] leading-6 transition-colors duration-300", lineTone(i))}
              >
                {line.text}
              </span>
            </button>
          );
        })}
      </div>
    ) : (
      <div className="flex flex-col gap-5 px-3 py-3">
        {paragraphs.map((paragraph, p) => (
          <p key={p} className="text-[15px] leading-7">
            {paragraph.map((i) => {
              const active = i === activeIndex;
              return (
                <span key={i}>
                  <span
                    ref={(node) => {
                      lineRefs.current[i] = node;
                    }}
                    role={seekable ? "button" : undefined}
                    tabIndex={seekable ? 0 : undefined}
                    title={seekable ? `Play from ${lines[i].timestamp}` : undefined}
                    onClick={seekable ? () => playFrom(i) : undefined}
                    onKeyDown={
                      seekable
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              playFrom(i);
                            }
                          }
                        : undefined
                    }
                    className={cn(
                      "rounded-[5px] outline-none transition-colors duration-300 [box-decoration-break:clone] focus-visible:ring-2 focus-visible:ring-primary/40",
                      lineTone(i),
                      active && "bg-primary/10",
                      seekable && !active && "cursor-pointer hover:bg-(--app-fill-strong)"
                    )}
                  >
                    {lines[i].text.trim()}
                  </span>{" "}
                </span>
              );
            })}
          </p>
        ))}
      </div>
    );

  return hasMedia ? (
    <div className="flex flex-col gap-2 pt-1 lg:h-[calc(100dvh-var(--app-nav-h)-28px)] lg:min-h-[560px] lg:flex-row">
      <div className="relative flex h-[62dvh] min-w-0 flex-1 items-center justify-center rounded-[20px] bg-(--vs-track) p-3 lg:h-full">
        <span className="absolute top-3 left-3 z-30">
          <BackButton onBack={onBack} plate />
        </span>
        <Media
          row={row}
          videoRef={videoRef}
          playing={playing}
          current={currentTime}
          onPlayingChange={setPlaying}
          onTime={setCurrentTime}
          onSeek={seekTo}
          onCoverError={() => setCoverFailed(true)}
        />
      </div>

      <aside className="vs-viewer flex w-full shrink-0 flex-col p-3 lg:h-full lg:w-[440px] xl:w-[500px]">
        {source}
        <div className="px-1 pt-3">{heading}</div>
        <div className="flex items-center justify-between gap-3 px-1 pt-4 pb-2">{views}</div>
        <div ref={scrollRef} className="vs-group min-h-0 flex-1 overscroll-contain p-1.5 lg:overflow-y-auto">
          {text}
        </div>
        <div className="flex gap-2 pt-3">{actions}</div>
      </aside>
    </div>
  ) : (
    // Nothing to play: the words take the stage, the details sit beside them.
    <div className="flex flex-col gap-6 pt-1 lg:flex-row lg:items-start lg:gap-10">
      <div className="min-w-0 flex-1 max-lg:contents lg:pb-10">
        <div className="max-lg:order-1">
          <BackButton onBack={onBack} />
          <div className="mx-auto max-w-3xl pt-6">{heading}</div>
        </div>
        <div className="mx-auto w-full max-w-3xl max-lg:order-3 max-lg:pb-10">
          <div className="flex items-center justify-between gap-3 pt-6 pb-2">{views}</div>
          <div className="-mx-3">{text}</div>
        </div>
      </div>
      <aside className="vs-viewer flex w-full shrink-0 flex-col gap-3 p-3 max-lg:order-2 lg:sticky lg:top-[calc(var(--app-nav-h)+12px)] lg:w-[352px]">
        {source}
        <div className="flex gap-2">{actions}</div>
      </aside>
    </div>
  );
}
