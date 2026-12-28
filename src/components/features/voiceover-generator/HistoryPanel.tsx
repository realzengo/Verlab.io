"use client";

import { TaggedText } from "@/components/features/voiceover-generator/VoiceTag";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Calendar,
  Check,
  ChevronDown,
  CircleCheck,
  Download,
  Loader2,
  Mic2,
  Pause,
  Play,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/IconButton";
import { exportSegmentsAsWav } from "@/lib/client/audio-export";
import { cn, downloadBlob } from "@/lib/utils";

export interface VoiceoverHistoryItem {
  id: string;
  title: string;
  voiceId: string;
  voiceName: string;
  modelId: string | null;
  generationMode: "line_by_line" | "all_at_once";
  languageCode: string;
  status: "generating" | "completed" | "failed";
  errorMessage: string | null;
  creditsQuoted: number;
  createdAt: string;
  scriptPreview: string;
  segmentCount: number;
  durationSeconds: number;
}

type DateFilter = "any" | "today" | "7d" | "30d";
type StatusFilter = "any" | "completed" | "failed" | "generating";

const DATE_FILTER_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: "any", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "any", label: "Any status" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
  { value: "generating", label: "Generating" },
];

function dateFromForFilter(filter: DateFilter): string | null {
  const now = new Date();
  switch (filter) {
    case "today":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    case "7d":
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    case "30d":
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    default:
      return null;
  }
}

function dateGroupLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function segmentUrl(id: string, index: number): string {
  return `/api/generate-voiceover/${id}/segments/${index}`;
}

// Compact, equal-width filter pill -- built for this row specifically rather
// than reusing PillDropdown, whose padding/label-prefix are sized for wider
// contexts and don't fit three across the 360px sidebar column without
// wrapping. `options[0]` is treated as the "unset" state: the chip shows the
// bare category label (muted) until a real value is picked, then swaps to
// showing that value (tinted), so it reads like the competitor's "+ Voice"
// idle chips without needing a separate placeholder string per filter.
function FilterChip({
  icon: Icon,
  label,
  value,
  options,
  onChange,
  align = "left",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isActive = value !== options[0]?.value;

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-9 w-full items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
          isActive ? "bg-primary/10 text-primary dark:bg-primary/25 dark:text-[#9db4ff]" : "bg-(--vs-grey) text-heading hover:bg-(--vs-grey-hover)"
        )}
      >
        <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" />
        <span className="min-w-0 flex-1 truncate text-left">{isActive ? options.find((o) => o.value === value)?.label : label}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-150", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            "absolute top-full z-50 mt-1.5 max-h-64 w-48 overflow-y-auto vs-pop vs-pop-in rounded-[16px] p-1.5",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex h-9 w-full items-center gap-2 rounded-[10px] px-2.5 text-left text-[13px] font-medium transition-colors",
                  selected ? "bg-(--vs-grey) text-heading" : "text-body hover:bg-(--vs-grey) hover:text-heading"
                )}
              >
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-primary dark:text-[#7d9bff]" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HistoryPanel({
  onSelect,
  selectingId,
  refreshSignal,
}: {
  onSelect: (item: VoiceoverHistoryItem) => void;
  selectingId?: string | null;
  refreshSignal?: number;
}) {
  const [items, setItems] = useState<VoiceoverHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [voiceFilter, setVoiceFilter] = useState("any");
  const [dateFilter, setDateFilter] = useState<DateFilter>("any");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("any");

  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playingIndex, setPlayingIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [knownVoices, setKnownVoices] = useState<Map<string, string>>(() => new Map());

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(searchInput), 350);
    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    (async () => {
      try {
        const params = new URLSearchParams();
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (voiceFilter !== "any") params.set("voiceId", voiceFilter);
        if (statusFilter !== "any") params.set("status", statusFilter);
        const from = dateFromForFilter(dateFilter);
        if (from) params.set("from", from);

        const response = await fetch(`/api/generate-voiceover?${params.toString()}`, { signal: controller.signal });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error ?? "Could not load history");
        const generations: VoiceoverHistoryItem[] = data.generations ?? [];
        setItems(generations);
        // Voices aren't a fixed catalog any more, so the filter offers every
        // voice seen in this session's history results.
        setKnownVoices((prev) => {
          const next = new Map(prev);
          for (const item of generations) next.set(item.voiceId, item.voiceName);
          return next.size === prev.size ? prev : next;
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load history");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    })();
    return () => controller.abort();
  }, [debouncedQuery, voiceFilter, dateFilter, statusFilter, refreshSignal]);

  const voiceFilterOptions = useMemo(
    () => [
      { value: "any", label: "Any voice" },
      ...Array.from(knownVoices, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
    ],
    [knownVoices]
  );

  const groups = useMemo(() => {
    const map = new Map<string, VoiceoverHistoryItem[]>();
    for (const item of items) {
      const label = dateGroupLabel(item.createdAt);
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(item);
    }
    return Array.from(map.entries());
  }, [items]);

  const hasActiveFilters = searchInput.trim() !== "" || voiceFilter !== "any" || dateFilter !== "any" || statusFilter !== "any";

  function clearFilters() {
    setSearchInput("");
    setVoiceFilter("any");
    setDateFilter("any");
    setStatusFilter("any");
  }

  function togglePlay(item: VoiceoverHistoryItem) {
    if (item.segmentCount === 0 || !audioRef.current) return;
    if (playingId === item.id) {
      if (isPlaying) audioRef.current.pause();
      else void audioRef.current.play();
      return;
    }
    setPlayingId(item.id);
    setPlayingIndex(0);
    audioRef.current.src = segmentUrl(item.id, 0);
    void audioRef.current.play();
  }

  function handleEnded() {
    const item = items.find((i) => i.id === playingId);
    if (!item || !audioRef.current) {
      setPlayingId(null);
      return;
    }
    const nextIndex = playingIndex + 1;
    if (nextIndex < item.segmentCount) {
      setPlayingIndex(nextIndex);
      audioRef.current.src = segmentUrl(item.id, nextIndex);
      void audioRef.current.play();
    } else {
      setPlayingId(null);
      setPlayingIndex(0);
    }
  }

  async function handleDownload(item: VoiceoverHistoryItem) {
    if (item.segmentCount === 0 || downloadingId) return;
    setDownloadingId(item.id);
    setError(null);
    try {
      const urls = Array.from({ length: item.segmentCount }, (_, i) => segmentUrl(item.id, i));
      const blob = await exportSegmentsAsWav(urls);
      downloadBlob(blob, `${(item.title || "voiceover").trim().replace(/\s+/g, "-").toLowerCase()}.wav`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export audio");
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDelete(item: VoiceoverHistoryItem) {
    if (deletingId) return;
    setDeletingId(item.id);
    try {
      const response = await fetch(`/api/generate-voiceover?id=${item.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Could not delete generation");
      }
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      if (playingId === item.id) {
        audioRef.current?.pause();
        setPlayingId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete generation");
    } finally {
      setDeletingId(null);
      setConfirmingDeleteId(null);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col max-lg:max-h-[70dvh]">
      <audio
        ref={audioRef}
        className="hidden"
        onEnded={handleEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <div className="space-y-2 pb-3 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search history"
            aria-label="Search history"
            className="h-11 w-full rounded-[12px] bg-(--vs-grey) pl-10 pr-3 text-sm text-heading outline-none transition-[background-color,box-shadow] placeholder:text-subtle hover:bg-(--vs-grey-hover) focus:bg-(--vs-panel) focus:shadow-[inset_0_0_0_1.5px_var(--vs-brand)]"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <FilterChip icon={Mic2} label="Voice" value={voiceFilter} options={voiceFilterOptions} onChange={setVoiceFilter} />
          <FilterChip
            icon={Calendar}
            label="Date"
            value={dateFilter}
            options={DATE_FILTER_OPTIONS}
            onChange={(value) => setDateFilter(value as DateFilter)}
          />
          <FilterChip
            icon={CircleCheck}
            label="Status"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            onChange={(value) => setStatusFilter(value as StatusFilter)}
            align="right"
          />
        </div>
        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 text-xs font-medium text-subtle transition-colors hover:text-heading"
            >
              <X className="h-3 w-3" /> Clear filters
            </button>
          </div>
        )}
      </div>

      <div className="-mx-1 flex-1 overflow-y-auto px-1 pb-1 [scrollbar-width:thin]">
        {error && (
          <p className="mb-2 rounded-xl bg-danger-tint px-3 py-2 text-xs font-medium text-danger" role="alert">
            {error}
          </p>
        )}

        {isLoading && items.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-subtle" />
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[16px] bg-(--vs-grey) px-6 py-14 text-center">
            <span aria-hidden className="mb-5 flex h-9 items-center gap-1">
              {[10, 20, 32, 16, 36, 24, 30, 12, 22].map((height, i) => (
                <span key={i} className="w-1 rounded-full bg-primary dark:bg-[#5c86ff]" style={{ height, opacity: 0.35 + height / 56 }} />
              ))}
            </span>
            <p className="text-base font-semibold tracking-[-0.02em] text-heading">{hasActiveFilters ? "No matches" : "No voiceovers yet"}</p>
            <p className="mt-1 text-[13px] leading-5 text-subtle">
              {hasActiveFilters ? "Try a different search or filter." : "Generations you create will show up here."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map(([label, groupItems]) => (
              <div key={label}>
                <p className="mb-2 px-1 text-[13px] font-medium text-subtle">{label}</p>
                <div className="space-y-2">
                  {groupItems.map((item) => {
                    const isSelecting = selectingId === item.id;
                    const isCurrent = playingId === item.id;
                    return (
                      <article
                        key={item.id}
                        className={cn(
                          "rounded-[16px] bg-(--vs-grey) p-3 transition-[background-color,box-shadow] duration-200",
                          isCurrent ? "shadow-[inset_0_0_0_1.5px_var(--vs-brand)]" : "hover:bg-(--vs-grey-hover)"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => togglePlay(item)}
                            disabled={item.status !== "completed"}
                            aria-label={isCurrent && isPlaying ? "Pause" : "Play"}
                            title={isCurrent && isPlaying ? "Pause" : "Play"}
                            className="group/play relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[12px] outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-default"
                          >
                            <Avatar name={item.voiceName} size="lg" hideInitials className="absolute inset-0 h-full! w-full! rounded-[12px]!" />
                            {item.status === "generating" ? (
                              <Loader2 className="relative h-4 w-4 animate-spin text-white" />
                            ) : item.status === "completed" ? (
                              <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0c0c0c] transition-transform duration-200 group-hover/play:scale-110">
                                {isCurrent && isPlaying ? <Pause className="h-3 w-3 fill-current" /> : <Play className="ml-0.5 h-3 w-3 fill-current" />}
                              </span>
                            ) : null}
                          </button>
                          <button
                            type="button"
                            onClick={() => item.status === "completed" && !isSelecting && onSelect(item)}
                            disabled={item.status !== "completed"}
                            className="min-w-0 flex-1 text-left outline-none disabled:cursor-default"
                          >
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold tracking-[-0.01em] text-heading">{item.title || item.voiceName}</span>
                              {item.status === "failed" && <Badge variant="danger">Failed</Badge>}
                              {item.status === "generating" && <Badge variant="warning">Generating</Badge>}
                            </span>
                            <span className="mt-0.5 block truncate text-xs tabular-nums text-subtle">
                              {item.title ? `${item.voiceName}, ` : ""}
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </button>
                          {item.status === "completed" && <span className="shrink-0 rounded-[8px] bg-heading/8 px-2 py-1 text-xs font-semibold tabular-nums text-heading">{formatDuration(item.durationSeconds)}</span>}
                        </div>

                        <p className="mt-2.5 line-clamp-2 text-[13px] leading-[1.45] text-body">{item.scriptPreview ? <TaggedText text={item.scriptPreview} /> : "(empty script)"}</p>

                        <div className="mt-2 flex h-8 items-center justify-between gap-2">
                          <span className="text-xs tabular-nums text-subtle">{item.status === "completed" ? `${item.segmentCount} segment${item.segmentCount === 1 ? "" : "s"}` : ""}</span>
                          <div className="flex items-center gap-0.5">
                            {isSelecting ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />
                            ) : confirmingDeleteId === item.id ? (
                              <>
                                <button type="button" onClick={() => setConfirmingDeleteId(null)} className="h-8 rounded-[8px] px-2.5 text-xs font-semibold text-heading transition-colors hover:bg-heading/8">
                                  Cancel
                                </button>
                                <button type="button" title="Confirm delete" disabled={deletingId === item.id} onClick={() => handleDelete(item)} className="flex h-8 items-center gap-1.5 rounded-[8px] bg-[#e5264b] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#cf1f41]">
                                  {deletingId === item.id && <Loader2 className="h-3 w-3 animate-spin" />} Delete
                                </button>
                              </>
                            ) : (
                              <>
                                {item.status === "completed" && (
                                  <IconButton title="Download" onClick={() => handleDownload(item)} disabled={downloadingId === item.id}>
                                    {downloadingId === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                                  </IconButton>
                                )}
                                <IconButton title="Delete" destructive onClick={() => setConfirmingDeleteId(item.id)}>
                                  <Trash2 className="h-4 w-4" />
                                </IconButton>
                              </>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
