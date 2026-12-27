"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpDown, Check, ChevronDown, ChevronLeft, ChevronRight, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { TikTokIcon, YouTubeIcon } from "@/components/landing/PlatformIcons";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { Switch } from "@/components/ui/Switch";
import { useNicheSidebar } from "@/components/dashboard/NicheSidebarContext";
import { cn, formatNumber } from "@/lib/utils";
import { SHORT_TEXT_MAX } from "@/lib/validation";

export type VideoPlatformFilter = "all" | "tiktok" | "youtube";
export type VideoTimeWindow = "all" | "24h" | "7d" | "30d" | "90d" | "365d";

/** The feed's starting window. Must match DEFAULT_FEED_WINDOW_DAYS in
 * src/lib/server/trending-videos.ts, which renders the first page on the
 * server. Not counted as an active filter while it's still the default. */
export const DEFAULT_VIDEO_TIME_WINDOW: VideoTimeWindow = "90d";
export type VideoSort = "rising" | "views" | "newest";
export type VideoLengthFilter = "" | "short" | "long";

export interface VideoRangeFilters {
  viewsMin: string;
  viewsMax: string;
  followersMin: string;
  followersMax: string;
  /** How many times a video's views beat the average of what's currently
   * matching, as a multiplier -- the "did this actually break out" dial, as
   * opposed to raw views (a 2M-view video on a channel whose videos all do
   * 2M isn't an outlier; a 2M-view video among 50K ones is). Computed
   * server-side, see outlierMin/outlierMax in niche-video-query.ts. */
  outlierMin: string;
  outlierMax: string;
  /** Views ÷ hours since posted -- how fast it's climbing right now, which
   * catches something 6 hours old on its way to viral that a raw view floor
   * would miss entirely. */
  viewsPerHourMin: string;
  viewsPerHourMax: string;
  /** 2-letter YouTube region codes; empty means worldwide. */
  countries: string[];
  /** Only videos already checked for a presenter. The feed hides the ones
   * that failed anyway; this also leaves out the ones not checked yet. */
  faceless: boolean;
  /** Shorts and TikToks, or long YouTube videos; empty means both. */
  length: VideoLengthFilter;
}

export const EMPTY_VIDEO_RANGE_FILTERS: VideoRangeFilters = {
  viewsMin: "",
  viewsMax: "",
  followersMin: "",
  followersMax: "",
  outlierMin: "",
  outlierMax: "",
  viewsPerHourMin: "",
  viewsPerHourMax: "",
  countries: [],
  faceless: false,
  length: "",
};

export function countActiveRangeFilters(filters: VideoRangeFilters): number {
  const { countries, faceless, ...ranges } = filters;
  return Object.values(ranges).filter(Boolean).length + (countries.length > 0 ? 1 : 0) + (faceless ? 1 : 0);
}

const PLATFORM_PILLS: { id: VideoPlatformFilter; label: string; Icon?: typeof TikTokIcon }[] = [
  { id: "all", label: "All" },
  { id: "tiktok", label: "TikTok", Icon: TikTokIcon },
  { id: "youtube", label: "YouTube", Icon: YouTubeIcon },
];

const SORT_OPTIONS: { id: VideoSort; label: string }[] = [
  { id: "rising", label: "Rising now" },
  { id: "views", label: "Most viewed" },
  { id: "newest", label: "Newest" },
];

const LENGTH_OPTIONS: { id: VideoLengthFilter; label: string }[] = [
  { id: "", label: "Both" },
  { id: "short", label: "Shorts" },
  { id: "long", label: "Long videos" },
];

/** The flat grey button behind Filters, Sort and the pager. */
const TOOL_BUTTON =
  "vs-edge inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[12px]! px-3.5 text-sm font-medium text-heading outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-40";

function useClickOutside(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open, onClose]);
  return ref;
}

/** All, TikTok or YouTube. On a phone the two platforms show their mark only. */
export function PlatformSwitch({ value, onChange }: { value: VideoPlatformFilter; onChange: (value: VideoPlatformFilter) => void }) {
  const layoutId = useId();
  return (
    <div role="group" aria-label="Platform" className="flex h-10 shrink-0 items-center rounded-[12px] bg-(--vs-track) p-[3px]">
      {PLATFORM_PILLS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={cn(
            "relative flex h-full cursor-pointer items-center rounded-[9px] px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50 @lg:px-4",
            id === value ? "text-heading" : "text-subtle hover:text-heading"
          )}
        >
          {id === value && (
            <motion.span
              layoutId={`${layoutId}-active`}
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
              className="absolute inset-0 rounded-[9px] bg-white shadow-[0_1px_3px_rgba(12,12,12,0.12)] dark:bg-white/14 dark:shadow-none"
            />
          )}
          <span className="relative flex items-center gap-2">
            {Icon && <Icon className="h-4 w-4" />}
            <span className={cn(Icon && "sr-only @lg:not-sr-only")}>{label}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** One filter: its name, what it is set to, then the control. Reset only
 * shows once there is something to reset. */
function FilterCard({
  label,
  hint,
  value,
  active,
  onReset,
  children,
  className,
}: {
  label: string;
  hint?: string;
  value?: string;
  active: boolean;
  onReset: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-[18px] bg-(--vs-grey) p-4 sm:p-5", className)}>
      <div className="flex min-h-6 items-center justify-between gap-3">
        <p className="text-[15px] font-semibold tracking-[-0.01em] text-heading">{label}</p>
        <span className="flex items-center gap-2 text-sm tabular-nums">
          {value && <span className={cn("font-medium", active ? "text-primary dark:text-[#7d9bff]" : "text-subtle")}>{value}</span>}
          {active && (
            <button
              type="button"
              onClick={onReset}
              aria-label={`Reset ${label.toLowerCase()}`}
              title="Reset"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-subtle outline-none transition-colors hover:bg-heading/10 hover:text-heading focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </span>
      </div>
      {hint && <p className="mt-0.5 text-[13px] leading-5 text-subtle">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

/** Choices that sit side by side; the picked ones turn black on white. */
function Choices<T extends string>({ items, isOn, onPick }: { items: { id: T; label: string }[]; isOn: (id: T) => boolean; onPick: (id: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={isOn(item.id)}
          onClick={() => onPick(item.id)}
          className={cn(
            "h-9 cursor-pointer rounded-[10px] px-3.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50",
            isOn(item.id) ? "bg-heading text-(--vs-panel)" : "bg-(--vs-panel) text-body hover:text-heading dark:bg-white/8"
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** A FilterCard wrapping a dual-handle RangeSlider -- shared by Views,
 * Subscribers, Outlier score and Views per hour. The handle at either bound (boundMin/
 * boundMax) is treated as "unbounded" and clears to "" rather than sending
 *the literal edge number. */
// Views/Subscribers deliberately aren't built from a formula -- the low end
// covers 0 up to just under 1M with increasingly large "nice" steps (most of
// a real video's view count lives here, so it gets the fine control), then a
// flat 500K ramp through the 1M-10M tier, then a widening tail up to 100M.
// The tail matters: the track used to stop at 10M, which meant "only show me
// videos over 10M views" was the most selective thing anyone could ask for,
// and there was no way at all to say "20M+" -- on TikTok and YouTube Shorts,
// where a genuine breakout hit routinely clears 50M, that's not the top of
// the market, it's the middle of it.
const VIEWS_LOW_HALF = [
  0, 10, 50, 100, 200, 400, 600, 800, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 750_000,
];
const VIEWS_MID_TIER = Array.from({ length: 19 }, (_, i) => 1_000_000 + i * 500_000);
const VIEWS_TOP_TIER = [
  12_500_000, 15_000_000, 17_500_000, 20_000_000, 25_000_000, 30_000_000, 40_000_000, 50_000_000, 75_000_000,
  100_000_000,
];
const VIEWS_BREAKPOINTS = [...VIEWS_LOW_HALF, ...VIEWS_MID_TIER, ...VIEWS_TOP_TIER];

// Outlier multiplier: how far a video's views beat the average of what's
// currently matching. 1x is "dead average", so the useful range starts just
// above it -- 0 is the "no filter" bound, not a meaningful multiplier.
const OUTLIER_BREAKPOINTS = [
  0, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100,
];

// Views per hour since posting -- momentum rather than total size. A 3-hour-
// old video at 30K/hr is on a far steeper curve than a month-old one sitting
// at 5M, and only this dial can tell them apart.
const VIEWS_PER_HOUR_BREAKPOINTS = [
  0, 100, 250, 500, 1_000, 2_000, 3_000, 5_000, 7_500, 10_000, 15_000, 25_000, 50_000, 75_000, 100_000, 250_000,
  500_000, 1_000_000,
];

// 1.5 reads as "1.5x", 20 as "20x" -- no trailing ".0" on whole multipliers.
function formatOutlier(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(2).replace(/0$/, "")}x`;
}

function formatViewsPerHour(value: number): string {
  return `${formatNumber(value)}/hr`;
}

function closestBreakpointIndex(value: number, breakpoints: number[]): number {
  let bestIndex = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < breakpoints.length; i++) {
    const diff = Math.abs(breakpoints[i] - value);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIndex = i;
    }
  }
  return bestIndex;
}

// A breakpoint list only has a few dozen entries -- if the native input's
// own step domain were just [0, breakpoints.length-1], each drag step would
// be a big, visible jump (the "cutting" feel). Instead the input drags
// across this much finer position range, and BREAKPOINT_POSITION_MAX steps
// (rounded to whichever breakpoint index that position is closest to) so
// the handle glides continuously under the cursor while the reported value
// still only ever lands on a clean number.
const BREAKPOINT_POSITION_MAX = 1000;

function breakpointIndexToPosition(index: number, count: number): number {
  return Math.round((index / (count - 1)) * BREAKPOINT_POSITION_MAX);
}

function positionToBreakpointIndex(position: number, count: number): number {
  return Math.round((position / BREAKPOINT_POSITION_MAX) * (count - 1));
}

function RangeFilterCard({
  label,
  hint,
  formatValue,
  boundMin,
  boundMax,
  step,
  breakpoints,
  minValue,
  maxValue,
  onChange,
  onReset,
}: {
  label: string;
  hint: string;
  formatValue: (value: number) => string;
  boundMin: number;
  boundMax: number;
  step: number;
  /** When given, the slider snaps between these fixed values (see
   * VIEWS_BREAKPOINTS) instead of dragging continuously through every
   * integer in [boundMin, boundMax]. */
  breakpoints?: number[];
  minValue: string;
  maxValue: string;
  onChange: (min: string, max: string) => void;
  onReset: () => void;
}) {
  const sliderMin = minValue ? Number(minValue) : boundMin;
  const sliderMax = maxValue ? Number(maxValue) : boundMax;
  function positionFor(value: number): number {
    return breakpoints ? breakpointIndexToPosition(closestBreakpointIndex(value, breakpoints), breakpoints.length) : value;
  }

  // For breakpoint cards, the native <input>'s controlled value has to be
  // this raw drag position -- NOT re-derived from the snapped breakpoint on
  // every render. Feeding the snapped value straight back in would fight
  // the browser's own smooth thumb tracking (it'd get reset to the nearest
  // breakpoint's position on every re-render, mid-drag), which is exactly
  // what produced the "cutting" feel. Re-synced from props (via the
  // lastMinValue/lastMaxValue comparison below) only when minValue/maxValue
  // changed for a reason other than this card's own onChange -- e.g. Reset
  // All, or the panel reopening with different already-applied filters.
  const [dragPosMin, setDragPosMin] = useState(() => positionFor(sliderMin));
  const [dragPosMax, setDragPosMax] = useState(() => positionFor(sliderMax));
  const [lastMinValue, setLastMinValue] = useState(minValue);
  const [lastMaxValue, setLastMaxValue] = useState(maxValue);
  if (minValue !== lastMinValue) {
    setLastMinValue(minValue);
    setDragPosMin(positionFor(sliderMin));
  }
  if (maxValue !== lastMaxValue) {
    setLastMaxValue(maxValue);
    setDragPosMax(positionFor(sliderMax));
  }

  const trackMin = breakpoints ? 0 : boundMin;
  const trackMax = breakpoints ? BREAKPOINT_POSITION_MAX : boundMax;
  const trackValueMin = breakpoints ? dragPosMin : sliderMin;
  const trackValueMax = breakpoints ? dragPosMax : sliderMax;
  // What the two handles say, in words: "Any", "100K+", "Up to 2M", "100K to 2M".
  const summary =
    minValue && maxValue
      ? `${formatValue(sliderMin)} to ${formatValue(sliderMax)}`
      : minValue
        ? `${formatValue(sliderMin)}+`
        : maxValue
          ? `Up to ${formatValue(sliderMax)}`
          : "Any";

  function handleTrackChange(nextTrackMin: number, nextTrackMax: number) {
    if (breakpoints) {
      setDragPosMin(nextTrackMin);
      setDragPosMax(nextTrackMax);
    }
    const nextMin = breakpoints ? breakpoints[positionToBreakpointIndex(nextTrackMin, breakpoints.length)] : nextTrackMin;
    const nextMax = breakpoints ? breakpoints[positionToBreakpointIndex(nextTrackMax, breakpoints.length)] : nextTrackMax;
    onChange(nextMin <= boundMin ? "" : String(nextMin), nextMax >= boundMax ? "" : String(nextMax));
  }

  return (
    <FilterCard label={label} hint={hint} value={summary} active={Boolean(minValue || maxValue)} onReset={onReset}>
      <RangeSlider
        label={label}
        min={trackMin}
        max={trackMax}
        step={breakpoints ? 1 : step}
        valueMin={trackValueMin}
        valueMax={trackValueMax}
        onChange={handleTrackChange}
      />
    </FilterCard>
  );
}

const COUNTRY_OPTIONS: { code: string; label: string }[] = [
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "IN", label: "India" },
  { code: "BR", label: "Brazil" },
  { code: "MX", label: "Mexico" },
  { code: "NL", label: "Netherlands" },
  { code: "SE", label: "Sweden" },
  { code: "PH", label: "Philippines" },
  { code: "JP", label: "Japan" },
  { code: "KR", label: "South Korea" },
  { code: "ES", label: "Spain" },
  { code: "IT", label: "Italy" },
];

export const PUBLISHING_DATE_OPTIONS: { id: VideoTimeWindow; label: string }[] = [
  { id: "all", label: "Any time" },
  { id: "24h", label: "Last 24 hours" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "365d", label: "Last year" },
];

/** Every filter in one dialog; on a phone it comes up from the bottom. The
 * parent mounts it on open, so the draft always starts from what is applied
 * and closing without Apply drops it. */
function FiltersDialog({
  platform,
  timeWindow,
  onTimeWindowChange,
  filters,
  onApply,
  onClear,
  onClose,
}: {
  platform: VideoPlatformFilter;
  timeWindow: VideoTimeWindow;
  onTimeWindowChange: (window: VideoTimeWindow) => void;
  filters: VideoRangeFilters;
  onApply: (filters: VideoRangeFilters) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [pending, setPending] = useState<VideoRangeFilters>(filters);
  const [pendingWindow, setPendingWindow] = useState<VideoTimeWindow>(timeWindow);
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    titleRef.current?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const set = (change: Partial<VideoRangeFilters>) => setPending((prev) => ({ ...prev, ...change }));

  return createPortal(
    <div className="vs-scrim fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-5" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="vs-modal flex max-h-[90dvh] w-full max-w-[860px] flex-col overflow-hidden max-sm:rounded-b-none"
      >
        <div className="flex items-start justify-between gap-4 px-5 pb-5 pt-6 sm:px-7 sm:pt-7">
          <div>
            <h2 ref={titleRef} tabIndex={-1} id={titleId} className="vs-title text-[28px] leading-none text-heading outline-none sm:text-[34px]">
              Filters
            </h2>
            <p className="mt-2 text-[15px] text-subtle">Keep only the videos that really broke out.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="vs-edge flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full! text-heading">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto px-5 pb-5 [scrollbar-width:thin] sm:grid-cols-2 sm:px-7">
          <RangeFilterCard
            label="Views"
            hint="Total views on the video"
            formatValue={formatNumber}
            boundMin={0}
            boundMax={100_000_000}
            step={10_000}
            breakpoints={VIEWS_BREAKPOINTS}
            minValue={pending.viewsMin}
            maxValue={pending.viewsMax}
            onChange={(min, max) => set({ viewsMin: min, viewsMax: max })}
            onReset={() => set({ viewsMin: "", viewsMax: "" })}
          />
          <RangeFilterCard
            label="Subscribers"
            hint="How big the creator already is"
            formatValue={formatNumber}
            boundMin={0}
            boundMax={100_000_000}
            step={10_000}
            breakpoints={VIEWS_BREAKPOINTS}
            minValue={pending.followersMin}
            maxValue={pending.followersMax}
            onChange={(min, max) => set({ followersMin: min, followersMax: max })}
            onReset={() => set({ followersMin: "", followersMax: "" })}
          />
          <RangeFilterCard
            label="Outlier score"
            hint="How far above the average it went"
            formatValue={formatOutlier}
            boundMin={0}
            boundMax={100}
            step={1}
            breakpoints={OUTLIER_BREAKPOINTS}
            minValue={pending.outlierMin}
            maxValue={pending.outlierMax}
            onChange={(min, max) => set({ outlierMin: min, outlierMax: max })}
            onReset={() => set({ outlierMin: "", outlierMax: "" })}
          />
          <RangeFilterCard
            label="Views per hour"
            hint="How fast it has climbed since posting"
            formatValue={formatViewsPerHour}
            boundMin={0}
            boundMax={1_000_000}
            step={100}
            breakpoints={VIEWS_PER_HOUR_BREAKPOINTS}
            minValue={pending.viewsPerHourMin}
            maxValue={pending.viewsPerHourMax}
            onChange={(min, max) => set({ viewsPerHourMin: min, viewsPerHourMax: max })}
            onReset={() => set({ viewsPerHourMin: "", viewsPerHourMax: "" })}
          />
          <FilterCard label="Length" active={Boolean(pending.length)} onReset={() => set({ length: "" })} className="sm:col-span-2">
            <Choices items={LENGTH_OPTIONS} isOn={(id) => id === pending.length} onPick={(length) => set({ length })} />
          </FilterCard>
          <FilterCard
            label="Posted"
            active={pendingWindow !== DEFAULT_VIDEO_TIME_WINDOW}
            onReset={() => setPendingWindow(DEFAULT_VIDEO_TIME_WINDOW)}
            className="sm:col-span-2"
          >
            <Choices items={PUBLISHING_DATE_OPTIONS} isOn={(id) => id === pendingWindow} onPick={setPendingWindow} />
          </FilterCard>
          {/* YouTube only: TikTok has no region to filter by. */}
          {platform === "youtube" && (
            <FilterCard label="Country" active={pending.countries.length > 0} onReset={() => set({ countries: [] })} className="sm:col-span-2">
              <Choices
                items={COUNTRY_OPTIONS.map(({ code, label }) => ({ id: code, label }))}
                isOn={(code) => pending.countries.includes(code)}
                onPick={(code) => set({ countries: pending.countries.includes(code) ? pending.countries.filter((c) => c !== code) : [...pending.countries, code] })}
              />
            </FilterCard>
          )}
          <div className="flex items-center justify-between gap-4 rounded-[18px] bg-(--vs-grey) p-4 sm:col-span-2 sm:p-5">
            <div>
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-heading">Faceless only</p>
              <p className="mt-0.5 text-[13px] leading-5 text-subtle">No real face on camera</p>
            </div>
            <Switch checked={pending.faceless} onCheckedChange={(faceless) => set({ faceless })} label="Faceless only" size="sm" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-(--vs-line-soft) px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={() => {
              setPending(EMPTY_VIDEO_RANGE_FILTERS);
              setPendingWindow(DEFAULT_VIDEO_TIME_WINDOW);
              onClear();
              onTimeWindowChange(DEFAULT_VIDEO_TIME_WINDOW);
            }}
            className={cn(TOOL_BUTTON, "h-11 px-5")}
          >
            Reset all
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(pending);
              onTimeWindowChange(pendingWindow);
            }}
            className="vs-btn h-11 px-7 text-sm"
          >
            Show videos
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Every niche on one line that slides, with an arrow at each end while there
 * is more to see. Same selection state as NicheSidebarContext. */
function NicheRow() {
  const { data, selected, toggle, clear } = useNicheSidebar();
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, data.availableNiches.length]);

  const slide = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.7, behavior: "smooth" });

  return (
    <div className="relative min-w-0 flex-1">
      <div ref={row} onScroll={measure} role="group" aria-label="Niches" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        <button type="button" aria-pressed={selected.size === 0} onClick={clear} className="vs-pill-tab h-10! shrink-0 rounded-[12px]! px-4!">
          All niches
        </button>
        {data.availableNiches.map((niche) => (
          <button key={niche} type="button" aria-pressed={selected.has(niche)} onClick={() => toggle(niche)} className="vs-pill-tab h-10! shrink-0 rounded-[12px]! px-3.5! first-letter:uppercase">
            {niche}
          </button>
        ))}
      </div>
      {([-1, 1] as const).map(
        (direction) =>
          (direction < 0 ? more.left : more.right) && (
            <span
              key={direction}
              className={cn(
                "pointer-events-none absolute inset-y-0 flex w-20 items-center from-(--app-canvas) from-45% to-transparent",
                direction < 0 ? "left-0 bg-linear-to-r" : "right-0 justify-end bg-linear-to-l"
              )}
            >
              <button type="button" tabIndex={-1} aria-hidden onClick={() => slide(direction)} className="vs-edge pointer-events-auto hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full! text-heading pointer-fine:flex">
                {direction < 0 ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
            </span>
          )
      )}
    </div>
  );
}

function SortDropdown({ sort, onSortChange }: { sort: VideoSort; onSortChange: (sort: VideoSort) => void }) {
  const [open, setOpen] = useState(false);
  const containerRef = useClickOutside(open, () => setOpen(false));
  const activeLabel = SORT_OPTIONS.find((o) => o.id === sort)?.label ?? "Sort";

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <button type="button" onClick={() => setOpen((prev) => !prev)} aria-expanded={open} aria-label={`Sort by ${activeLabel}`} className={cn(TOOL_BUTTON, "max-lg:w-10 max-lg:px-0")}>
        <ArrowUpDown className="h-4 w-4 lg:hidden" />
        <span className="hidden lg:inline">{activeLabel}</span>
        <ChevronDown className={cn("hidden h-4 w-4 text-subtle transition-transform lg:block", open && "rotate-180")} />
      </button>

      {open && (
        <div className="vs-pop vs-pop-in absolute right-0 top-[calc(100%+6px)] z-30 w-48 rounded-[16px] p-1.5">
          {SORT_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === sort}
              onClick={() => {
                onSortChange(option.id);
                setOpen(false);
              }}
              className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 text-left text-sm font-medium text-heading outline-none transition-colors hover:bg-(--vs-fill) focus-visible:bg-(--vs-fill)"
            >
              {option.label}
              {option.id === sort && <Check className="h-4 w-4 shrink-0 text-primary dark:text-[#7d9bff]" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Previous and next, at the foot of the grid. */
export function PaginationControls({
  page,
  hasMore,
  onPageChange,
}: {
  page: number;
  hasMore: boolean;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => onPageChange(page - 1)} disabled={page === 1} className={cn(TOOL_BUTTON, "h-11 pl-3 pr-4")}>
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>
      <span className="min-w-20 text-center text-sm font-medium tabular-nums text-subtle">Page {page}</span>
      <button type="button" onClick={() => onPageChange(page + 1)} disabled={!hasMore} className={cn(TOOL_BUTTON, "h-11 pl-4 pr-3")}>
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

/** The page's one big field: videos, creators, hashtags. */
export function NicheSearch({
  query,
  onQueryChange,
  onSubmit,
  error,
  loading,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (value: string) => void;
  /** A quiet note under the field when the last search was refused. */
  error?: string | null;
  loading?: boolean;
}) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(query);
      }}
      className="w-full max-w-[760px]"
    >
      <div className="vs-composer relative rounded-[24px] p-2 sm:p-2.5">
        <div className="flex items-center gap-2.5 pl-2.5 sm:gap-3">
          {loading ? <Loader2 className="h-5 w-5 shrink-0 animate-spin text-subtle" /> : <Search className="h-5 w-5 shrink-0 text-subtle" strokeWidth={1.75} />}
          <input
            type="text"
            enterKeyHint="search"
            aria-label="Search videos"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Topic, creator or hashtag"
            maxLength={SHORT_TEXT_MAX}
            className="h-12 min-w-0 flex-1 bg-transparent text-base text-heading outline-none placeholder:text-subtle sm:h-14 sm:text-[17px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                onSubmit("");
              }}
              aria-label="Clear search"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-subtle transition-colors hover:bg-(--vs-fill) hover:text-heading"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button type="submit" aria-label="Search" className="vs-btn h-12 shrink-0 rounded-[14px]! text-[15px] max-sm:w-12 max-sm:px-0! sm:px-7!">
            <ArrowRight className="h-5 w-5 sm:hidden" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </div>
      </div>
      {error && <p className="mt-3 text-center text-sm text-danger">{error}</p>}
    </form>
  );
}

/** Niches on the left, Filters and Sort on the right. Stays on screen while
 * the grid scrolls. */
export function NicheToolbar({
  platform,
  timeWindow,
  onTimeWindowChange,
  rangeFilters,
  onApplyRangeFilters,
  onClearRangeFilters,
  sort,
  onSortChange,
}: {
  platform: VideoPlatformFilter;
  timeWindow: VideoTimeWindow;
  onTimeWindowChange: (window: VideoTimeWindow) => void;
  rangeFilters: VideoRangeFilters;
  onApplyRangeFilters: (filters: VideoRangeFilters) => void;
  onClearRangeFilters: () => void;
  sort: VideoSort;
  onSortChange: (sort: VideoSort) => void;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  const activeCount = countActiveRangeFilters(rangeFilters) + (timeWindow !== DEFAULT_VIDEO_TIME_WINDOW ? 1 : 0);

  return (
    <div className="sticky top-(--app-nav-h) z-20 -mx-4 flex items-center gap-2 bg-(--app-canvas) px-4 py-3 md:-mx-5 md:px-5">
      <NicheRow />
      <button
        type="button"
        onClick={() => setFiltersOpen(true)}
        aria-haspopup="dialog"
        aria-label={activeCount > 0 ? `Filters, ${activeCount} on` : "Filters"}
        className={cn(TOOL_BUTTON, "relative max-lg:w-10 max-lg:px-0")}
      >
        <SlidersHorizontal className="h-4 w-4" />
        <span className="hidden lg:inline">Filters</span>
        {activeCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold tabular-nums text-white max-lg:absolute max-lg:-right-1.5 max-lg:-top-1.5">
            {activeCount}
          </span>
        )}
      </button>
      <SortDropdown sort={sort} onSortChange={onSortChange} />

      {filtersOpen && (
        <FiltersDialog
          platform={platform}
          timeWindow={timeWindow}
          onTimeWindowChange={onTimeWindowChange}
          filters={rangeFilters}
          onApply={(filters) => {
            onApplyRangeFilters(filters);
            setFiltersOpen(false);
          }}
          onClear={onClearRangeFilters}
          onClose={closeFilters}
        />
      )}
    </div>
  );
}
