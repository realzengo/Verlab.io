"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Captions,
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  Loader2,
  Minus,
  Move,
  MoveHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  ScanFace,
  Scaling,
  Sparkles,
  Type,
  Upload,
  X,
} from "lucide-react";
import { PlasticButton } from "@/components/ui/plastic-button";
import { Switch } from "@/components/ui/Switch";
import { Segmented, useMediaQuery } from "@/components/clipping/parts";
import type { ClipWorkspace, SourceState, TrackState } from "@/components/clipping/useClipWorkspace";
import {
  CAPTION_FONTS,
  CAPTION_TEMPLATES,
  CAPTION_PRESET_Y,
  HOOK_PRESET_Y,
  NO_ADJUST,
  OUTPUT_SIZES,
  PANEL_NAMES,
  captionTakesColor,
  isAdjusted,
  panelAdjust,
  withPanelAdjust,
  planFor,
  usesTracking,
  createFramePainter,
  cropAspectFor,
  fontsFor,
  hookHighlight,
  isLight,
  keepRanges,
  loadCaptionFonts,
  prepareCaptions,
  rangesDuration,
  wordKey,
  type CaptionFont,
  type CaptionBox,
  type CaptionPosition,
  type CaptionTemplate,
  type ClipEditSettings,
  type ClipSource,
  type FrameCrop,
  type FramePlacement,
  type PanelAdjust,
  type PanelPlacement,
  type HookMotion,
  type HookStyle,
} from "@/lib/client/clip-render";
import { ALL_LAYOUTS, CLIP_STYLES, LAYOUTS, sceneAt, type LayoutId } from "@/lib/client/clip-layouts";
import type { ZoomStyle } from "@/lib/client/clip-fill-camera";
import { cameraPath, centerAt, type CameraMode } from "@/lib/client/clip-reframe";
import { loadWaveform, type Waveform } from "@/lib/client/clip-waveform";
import {
  formatClock,
  isRtlText,
  type ClipAspect,
  type ClipMoment,
  type ClipProject,
  type TranscriptWord,
} from "@/lib/clips";
import { cn } from "@/lib/utils";
// Caption and hook typefaces (Open Sauce One comes from the root layout).
import "@fontsource/montserrat/latin-700.css";
import "@fontsource/montserrat/latin-800.css";
import "@fontsource/montserrat/latin-900.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/poppins/latin-900.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-800.css";
import "@fontsource/inter/latin-900.css";
import "@fontsource/anton/latin-400.css";
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/luckiest-guy/latin-400.css";
import "./montserrat-arabic.css";
import "./komika-axis.css";
import { FontSelect } from "@/components/clipping/FontSelect";

const MIN_CLIP_SECONDS = 5;
const TRIM_STEP = 0.5;
const BACKGROUND_MAX_BYTES = 300 * 1024 * 1024;

// The preview canvas's resolution; the stage decides how big it shows.
const PREVIEW_SIZES: Record<ClipAspect, { width: number; height: number }> = {
  "9:16": { width: 720, height: 1280 },
  "1:1": { width: 960, height: 960 },
  "16:9": { width: 1280, height: 720 },
};

const SURFACE =
  "border border-hairline bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-18px_rgba(16,24,40,0.14)] dark:bg-white/[0.03] dark:shadow-none";
/** An editor canvas: a quiet fill with a fine dot grid. */
const STAGE_BACKDROP =
  "bg-[#F6F6F7] bg-[radial-gradient(rgba(16,24,40,0.09)_1px,transparent_1px)] [background-size:18px_18px] dark:bg-black/20 dark:bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)]";

type SettingsTab = "captions" | "hook" | "video";

const SETTINGS_TABS: { value: SettingsTab; label: string; icon: typeof Captions }[] = [
  { value: "captions", label: "Captions", icon: Captions },
  { value: "hook", label: "Hook", icon: Type },
  { value: "video", label: "Video", icon: Clapperboard },
];

/** Phones get the editor as a full-screen view, like a native editing app. */
const PHONE = "(max-width: 767px)";

type Point = { x: number; y: number };

/**
 * Where TikTok, Reels and Shorts lay their own buttons and text over a 9:16
 * video, as fractions of the frame. Captions kept clear of these stay readable.
 */
const APP_UI_ZONES = [
  { x: 0, y: 0, w: 1, h: 0.09 }, // tabs and search
  { x: 0.86, y: 0.42, w: 0.14, h: 0.38 }, // like, comment and share
  { x: 0, y: 0.8, w: 1, h: 0.2 }, // name, description and sound
];
const SAFE_ZONE_FILL =
  "bg-black/25 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.16)_0_2px,transparent_2px_7px)]";
/** What can be moved around the frame. */
type Movable = "caption" | "hook";
/** How near the center lines a dragged caption or hook snaps onto them. */
const SNAP = 0.025;
/** How near the AI's framing (or the middle, in manual) a dragged picture snaps back onto it, as a share of the source width. */
const PAN_SNAP = 0.015;
// Correcting an AI panel: how far its crop zooms out and in on the AI's, and
// the least of the source's height it may show (closer only blows up pixels).
// Out goes far enough to undo a cam the AI framed far too tight: until the
// crop takes in the whole source (zoomWithin), at most 5x what the AI showed.
const PANEL_ZOOM_MIN = 0.2;
const PANEL_ZOOM_MAX = 4;
/** One press of a panel's − or + button. */
const PANEL_ZOOM_STEP = 1.25;
const PANEL_MIN_SHOWN = 0.08;

/** The AI panel under a point on the preview (client coordinates), if any. */
function panelAt(panels: PanelPlacement[], canvas: HTMLElement, clientX: number, clientY: number) {
  const box = canvas.getBoundingClientRect();
  const x = (clientX - box.left) / box.width;
  const y = (clientY - box.top) / box.height;
  return panels.find((p) => x >= p.rect.x && x <= p.rect.x + p.rect.w && y >= p.rect.y && y <= p.rect.y + p.rect.h) ?? null;
}

/**
 * A panel's zoom, kept to what changes the picture: its crop no bigger than
 * the source (`shown` was measured at the panel's current zoom), and no
 * smaller than PANEL_MIN_SHOWN of it. No snapping to 1: a pinch moves a
 * percent at a time and would never get off it (Reset puts it back).
 */
function zoomWithin(panel: PanelPlacement, wanted: number): number {
  const current = panel.adjust.zoom;
  const height = panel.shown.sh / panel.srcH;
  const share = Math.max(panel.shown.sw / panel.srcW, height);
  const min = Math.max(PANEL_ZOOM_MIN, Math.min(current, current * share));
  const max = Math.min(PANEL_ZOOM_MAX, Math.max(current, (current * height) / PANEL_MIN_SHOWN));
  return Math.min(max, Math.max(min, wanted));
}

const positionOf = (settings: ClipEditSettings, what: Movable) =>
  what === "caption" ? settings.captionPosition : settings.hookPosition;

/** Its custom spot, or null while a preset (which moves with the layout) places it. */
function customSpot(settings: ClipEditSettings, what: Movable): Point | null {
  if (positionOf(settings, what) !== "custom") return null;
  return what === "caption" ? { x: settings.captionX, y: settings.captionY } : { x: settings.hookX, y: settings.hookY };
}

/** The settings that move it to (x, y): kept off the very edges, and onto the center lines when close. */
function moveTo(what: Movable, x: number, y: number, snap: boolean) {
  const snapX = snap && Math.abs(x - 0.5) < SNAP;
  const snapY = snap && Math.abs(y - 0.5) < SNAP;
  const round = (v: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000;
  const to = { x: snapX ? 0.5 : round(x, 0.05, 0.95), y: snapY ? 0.5 : round(y, 0.04, 0.96) };
  const patch: Partial<ClipEditSettings> =
    what === "caption"
      ? { captionPosition: "custom", captionX: to.x, captionY: to.y }
      : { hookPosition: "custom", hookX: to.x, hookY: to.y };
  return { patch, snapX, snapY };
}

/** How small and big the captions and hook can be made (multiples of their style's own size). */
const SIZE_MIN = 0.6;
const SIZE_MAX = 1.6;

const sizeOf = (settings: ClipEditSettings, what: Movable) =>
  what === "caption" ? settings.captionSize : settings.hookSize;

/** The settings that make it `size`: held within the limits, and onto 100% when close. */
function resizeTo(what: Movable, size: number): Partial<ClipEditSettings> {
  const held = Math.min(SIZE_MAX, Math.max(SIZE_MIN, size));
  const next = Math.abs(held - 1) < 0.04 ? 1 : Math.round(held * 100) / 100;
  return what === "caption" ? { captionSize: next } : { hookSize: next };
}

/** The step an arrow key moves things by (Shift for bigger ones), or null for other keys. */
function nudgeFor(event: React.KeyboardEvent): Point | null {
  const step = event.shiftKey ? 0.05 : 0.01;
  const moves: Record<string, Point> = {
    ArrowLeft: { x: -step, y: 0 },
    ArrowRight: { x: step, y: 0 },
    ArrowUp: { x: 0, y: -step },
    ArrowDown: { x: 0, y: step },
  };
  return moves[event.key] ?? null;
}

/** Whether a box (fractions of the frame) sits mostly behind the apps' own buttons and text. */
function behindAppUi(box: { x: number; y: number; width: number; height: number }): boolean {
  const area = box.width * box.height;
  return APP_UI_ZONES.some((zone) => {
    const w = Math.min(box.x + box.width, zone.x + zone.w) - Math.max(box.x, zone.x);
    const h = Math.min(box.y + box.height, zone.y + zone.h) - Math.max(box.y, zone.y);
    return w > 0 && h > 0 && (w * h) / area > 0.2;
  });
}

export function ClipEditor({
  project,
  clips,
  workspace,
  onBack,
  onExport,
}: {
  project: ClipProject;
  clips: ClipMoment[];
  workspace: ClipWorkspace;
  onBack: () => void;
  onExport: () => void;
}) {
  const [activeId, setActiveId] = useState(clips[0]?.id);
  const [applied, setApplied] = useState(false);
  const [tab, setTab] = useState<SettingsTab>("captions");
  // Phones: the settings open as a sheet over the lower part of the screen.
  const [sheet, setSheet] = useState(false);
  const phone = useMediaQuery(PHONE);
  // The full-screen editor covers the page; the page under it stays put.
  useEffect(() => {
    if (!phone) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [phone]);
  // Where the preview last put the captions and hook (presets move with the
  // layout), and which position pad is in use, so the preview shows what moves.
  const [anchors, setAnchors] = useState<Record<Movable, Point | null> & { key: string }>({
    key: "",
    caption: null,
    hook: null,
  });
  const [placing, setPlacing] = useState<Movable | null>(null);
  const active = clips.find((clip) => clip.id === activeId) ?? clips[0];
  const previewKey = active ? `${active.id}-${workspace.settingsFor(active).aspect}` : "";
  const onAnchor = useCallback(
    (what: Movable, point: Point | null) =>
      setAnchors((current) => ({
        ...(current.key === previewKey ? current : { caption: null, hook: null }),
        key: previewKey,
        [what]: point,
      })),
    [previewKey]
  );
  const { requestSource } = workspace;

  // Coming back to Edit (or a clip that never started) re-requests its cut;
  // already-fetched ones resolve from the cache.
  useEffect(() => {
    for (const clip of clips) requestSource(clip);
  }, [clips, requestSource]);

  // The cut's loudness: jump cuts go only where it's really quiet.
  const audio = useWaveform(active ? workspace.sources[active.id]?.source : undefined);

  if (!active) return null;
  const settings = workspace.settingsFor(active);
  const source = workspace.sources[active.id];
  const output = OUTPUT_SIZES[settings.aspect];
  const change = (patch: Partial<ClipEditSettings>) => {
    setApplied(false);
    workspace.updateSettings(active, patch);
  };

  const applyToAll = clips.length > 1 && (
    <button
      type="button"
      onClick={() => {
        workspace.applyStyleToAll(active, clips);
        setApplied(true);
      }}
      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-hairline text-[13px] font-medium text-heading transition-colors hover:bg-(--app-fill) md:h-9"
    >
      {applied ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : <Copy className="h-3.5 w-3.5" />}
      {applied ? "Style applied to all clips" : `Apply this style to all ${clips.length} clips`}
    </button>
  );

  return (
    <div
      className={cn(
        "grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_420px]",
        "max-md:fixed max-md:inset-0 max-md:z-50 max-md:flex max-md:flex-col max-md:items-stretch max-md:gap-0 max-md:bg-app"
      )}
    >
      {/* Phones: the editor's own top bar (the page header is under this view) */}
      <div className="flex items-center gap-1.5 border-b border-hairline bg-surface pb-2 pl-1.5 pr-3 pt-[max(8px,env(safe-area-inset-top))] md:hidden">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to clips"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-heading outline-none transition-[transform,background-color] active:scale-95 active:bg-(--app-fill) focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2} />
        </button>
        <input
          value={settings.title}
          dir="auto"
          maxLength={90}
          onChange={(event) => change({ title: event.target.value })}
          placeholder="Name this clip"
          aria-label="Post title"
          className="h-10 min-w-0 flex-1 truncate rounded-[10px] bg-transparent px-2 text-[16px] font-semibold tracking-[-0.01em] text-heading outline-none transition-colors placeholder:text-subtle/60 focus:bg-(--app-fill)"
        />
        <PlasticButton
          className="mb-1 h-10 shrink-0 rounded-[14px] px-4"
          text={clips.length > 1 ? `Export ${clips.length}` : "Export"}
          trailing={<ArrowRight className="h-4 w-4" strokeWidth={2} />}
          onClick={onExport}
        />
      </div>

      {/* The stage: which clip, its name, the preview and the timeline */}
      <section
        className={cn(
          "flex h-[min(82dvh,780px)] min-h-[520px] flex-col overflow-hidden rounded-[24px] xl:sticky xl:top-6 xl:h-[calc(100dvh-190px)]",
          SURFACE,
          "max-md:h-auto max-md:min-h-0 max-md:flex-1 max-md:rounded-none max-md:border-0 max-md:shadow-none"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 border-b border-hairline px-3 py-2.5 sm:px-4",
            // Phones show the title in the top bar, so this row is only the clip switcher there
            // (hidden while the settings sheet is up, to keep the preview big).
            clips.length > 1 && !sheet ? "max-md:justify-center max-md:py-2" : "max-md:hidden"
          )}
        >
          {clips.length > 1 && (
            <div
              role="tablist"
              aria-label="Selected clips"
              className="flex shrink-0 items-center gap-0.5 rounded-full bg-(--app-fill) p-1"
            >
              {clips.map((clip, index) => {
                const state = workspace.sources[clip.id]?.status;
                const current = clip.id === active.id;
                return (
                  <button
                    key={clip.id}
                    type="button"
                    role="tab"
                    aria-selected={current}
                    aria-label={workspace.settingsFor(clip).title || clip.title}
                    title={workspace.settingsFor(clip).title || clip.title}
                    onClick={() => setActiveId(clip.id)}
                    className={cn(
                      "relative flex h-8 min-w-10 items-center justify-center rounded-full px-2.5 font-mono text-[12px] outline-none md:h-7 md:min-w-9 transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                      current
                        ? "bg-surface text-heading shadow-[0_1px_2px_rgba(16,24,40,0.1),0_0_0_0.5px_rgba(16,24,40,0.06)] dark:bg-white/[0.12] dark:shadow-none"
                        : "text-subtle hover:text-heading"
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                    {state === "loading" && <Loader2 className="ml-1 h-3 w-3 animate-spin opacity-60" />}
                    {state === "error" && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-danger" />}
                  </button>
                );
              })}
            </div>
          )}
          <label className="group flex min-w-0 flex-1 items-center gap-1.5 rounded-[10px] px-2 py-1 transition-colors focus-within:bg-(--app-fill) hover:bg-(--app-fill) max-md:hidden">
            <input
              value={settings.title}
              dir="auto"
              maxLength={90}
              onChange={(event) => change({ title: event.target.value })}
              placeholder="Name this clip"
              aria-label="Post title"
              title="Post title, also the file name"
              className="min-w-0 flex-1 truncate bg-transparent text-[15px] font-semibold tracking-[-0.01em] text-heading outline-none placeholder:text-subtle/60"
            />
            <Pencil className="h-3.5 w-3.5 shrink-0 text-subtle opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-0" />
          </label>
          <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-subtle sm:inline">
            {settings.aspect} · {output.width}×{output.height}
          </span>
        </div>

        <ClipPreview
          key={previewKey}
          clip={active}
          source={source}
          track={workspace.tracks[active.id]}
          background={workspace.background?.url ?? null}
          settings={settings}
          words={project.transcript ?? []}
          thumbnailUrl={project.thumbnailUrl}
          focus={tab === "hook" ? "hook" : "caption"}
          placing={placing}
          compact={sheet}
          onAnchor={onAnchor}
          onRetry={() => workspace.retrySource(active)}
          onChange={change}
        />
      </section>

      {/* Settings, by tab, with the export pinned at the foot */}
      <aside
        className={cn(
          "flex flex-col overflow-hidden rounded-[24px] xl:sticky xl:top-6 xl:h-[calc(100dvh-190px)] xl:min-h-[520px]",
          SURFACE,
          "max-md:shrink-0",
          sheet
            ? "max-md:relative max-md:z-10 max-md:-mt-3 max-md:h-[min(46dvh,460px)] max-md:rounded-b-none max-md:rounded-t-[22px] max-md:border-x-0 max-md:border-b-0 max-md:shadow-[0_-16px_40px_-20px_rgba(16,24,40,0.35)]"
            : "max-md:rounded-none max-md:border-x-0 max-md:border-b-0 max-md:shadow-none"
        )}
      >
        <div className={cn("border-b border-hairline p-3", !sheet && "max-md:hidden")}>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <Segmented<SettingsTab>
                label="Settings"
                value={tab}
                onChange={setTab}
                options={SETTINGS_TABS.map(({ value, label }) => ({ value, label }))}
              />
            </div>
            <button
              type="button"
              onClick={() => setSheet(false)}
              aria-label="Close settings"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--app-fill) text-heading outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-primary/40 md:hidden"
            >
              <ChevronDown className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
          </div>
        </div>
        <div
          className={cn(
            "min-h-0 flex-1 xl:overflow-y-auto xl:[scrollbar-width:thin]",
            "max-md:overflow-y-auto max-md:overscroll-contain max-md:pb-[env(safe-area-inset-bottom)]",
            !sheet && "max-md:hidden"
          )}
        >
          <ClipSettingsPanel
            tab={tab}
            thumbnailUrl={project.thumbnailUrl}
            clip={active}
            settings={settings}
            track={workspace.tracks[active.id]}
            words={project.transcript ?? []}
            audio={audio}
            background={workspace.background}
            onBackground={workspace.setBackground}
            anchors={anchors.key === previewKey ? anchors : { caption: null, hook: null }}
            onPlacing={setPlacing}
            onChange={change}
          />
          {applyToAll && <div className="border-t border-hairline px-5 py-4 md:hidden">{applyToAll}</div>}
        </div>
        <div className="border-t border-hairline p-4 max-md:hidden">
          {applyToAll && <div className="mb-3">{applyToAll}</div>}
          <PlasticButton
            className="h-12 w-full rounded-[18px] text-[15px]"
            text={clips.length > 1 ? `Export ${clips.length} clips` : "Export clip"}
            trailing={<ArrowRight className="h-4 w-4" strokeWidth={2} />}
            onClick={onExport}
          />
          <p className="mt-2.5 text-center text-[12px] text-subtle">
            {workspace.serverRenders
              ? "Rendered on Verlab's servers in full HD"
              : "Rendered in your browser in full HD"}
          </p>
        </div>
        {/* Phones: a tab bar at the foot; each tab opens the settings sheet */}
        <nav
          aria-label="Edit"
          className={
            sheet ? "hidden" : "grid grid-cols-3 px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 md:hidden"
          }
        >
          {SETTINGS_TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setTab(value);
                setSheet(true);
              }}
              className="flex flex-col items-center gap-1 rounded-[14px] py-2 text-[11px] font-medium text-body outline-none transition-[background-color,transform] active:scale-95 active:bg-(--app-fill) focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <Icon className="h-[22px] w-[22px] text-heading" strokeWidth={1.75} />
              {label}
            </button>
          ))}
        </nav>
      </aside>
    </div>
  );
}

function Row({
  label,
  children,
  hint,
  action,
}: {
  label: string;
  children?: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-[18px]">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <span className="text-[13px] font-semibold tracking-[-0.005em] text-heading">{label}</span>
        {action ?? (hint && <span className="text-[12px] text-subtle">{hint}</span>)}
      </div>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex min-w-0 flex-col">
        <span className="text-[13px] text-heading">{label}</span>
        <span className="text-[12px] leading-snug text-subtle">{description}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} size="sm" label={label} />
    </div>
  );
}

const INPUT =
  "h-11 w-full rounded-[10px] border border-hairline bg-surface px-3.5 text-[16px] text-heading md:h-10 md:text-[14px] outline-none transition-[border-color,box-shadow] placeholder:text-subtle/60 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 dark:bg-transparent";

// Swatches for the template picker: CSS stand-ins for what the painter draws.
// The animated ones play their motion while hovered or selected (clip-swatch-* in globals.css).
const STROKE: CSSProperties = {
  WebkitTextStroke: "3px #000",
  paintOrder: "stroke fill",
};
const family = (font: CaptionFont): CSSProperties => ({
  fontFamily: `${CAPTION_FONTS[font].family}, sans-serif`,
});
const TEMPLATE_SWATCHES: {
  value: Exclude<CaptionTemplate, "off">;
  label: string;
  group: "Animated" | "Classic";
  sample: ReactNode;
}[] = [
  {
    value: "pop",
    label: "Pop",
    group: "Animated",
    sample: (
      <span
        className="clip-swatch-pop inline-block text-[16px] font-black uppercase text-white"
        style={{ ...STROKE, ...family("montserrat") }}
      >
        Viral
      </span>
    ),
  },
  {
    value: "drop",
    label: "Drop",
    group: "Animated",
    sample: (
      <span className="text-[17px] uppercase text-white" style={{ ...STROKE, ...family("anton") }}>
        Go <span className="clip-swatch-drop inline-block text-[#FFE14D]">viral</span>
      </span>
    ),
  },
  {
    value: "slide",
    label: "Slide",
    group: "Animated",
    sample: (
      <span className="font-extrabold text-white" style={family("poppins")}>
        go <span className="clip-swatch-slide inline-block rounded-[5px] bg-primary px-1">viral</span>
      </span>
    ),
  },
  {
    value: "reveal",
    label: "Reveal",
    group: "Animated",
    sample: (
      <span className="font-extrabold text-white" style={family("inter")}>
        {["go", "viral", "now"].map((word, i) => (
          <span
            key={word}
            className={cn("clip-swatch-rise inline-block", i > 0 && "ml-[0.28em]", i === 1 && "text-[#FFE14D]")}
            style={{ animationDelay: `${i * 0.18}s` }}
          >
            {word}
          </span>
        ))}
      </span>
    ),
  },
  {
    value: "aurora",
    label: "Aurora",
    group: "Animated",
    sample: (
      <span
        className="clip-swatch-aurora inline-block bg-[linear-gradient(90deg,#7DD3FC,#A78BFA,#F472B6,#7DD3FC)] bg-[length:200%_100%] bg-clip-text font-extrabold uppercase text-transparent [filter:drop-shadow(0_0_6px_rgba(167,139,250,0.9))]"
        style={family("poppins")}
      >
        Go viral
      </span>
    ),
  },
  {
    value: "deep",
    label: "Deep",
    group: "Animated",
    sample: (
      <span
        className="font-black uppercase text-white [text-shadow:1px_1px_0_#111827,2px_2px_0_#111827,3px_3px_0_#111827,4px_4px_0_#111827,5px_5px_0_#111827]"
        style={family("montserrat")}
      >
        Go <span className="text-[#FFE14D]">viral</span>
      </span>
    ),
  },
  {
    value: "hormozi",
    label: "Hormozi",
    group: "Classic",
    sample: (
      <span className="font-black uppercase text-white" style={STROKE}>
        <span className="text-[#FFE14D]">Go</span> <span className="text-[#4ADE80]">viral</span>
      </span>
    ),
  },
  {
    value: "karaoke",
    label: "Karaoke",
    group: "Classic",
    sample: (
      <span className="font-black uppercase text-white" style={STROKE}>
        Go <span className="rounded-md bg-primary px-1">viral</span>
      </span>
    ),
  },
  {
    value: "beast",
    label: "Beast",
    group: "Classic",
    sample: (
      <span className="text-[15px] font-black uppercase text-white [text-shadow:0_3px_0_#000]" style={STROKE}>
        Go <span className="text-[#FFE14D]">viral</span>
      </span>
    ),
  },
  {
    value: "neon",
    label: "Neon",
    group: "Classic",
    sample: (
      <span className="font-extrabold uppercase text-white [text-shadow:0_0_8px_#22D3EE,0_0_16px_#22D3EE]">
        Go <span className="text-[#F472B6] [text-shadow:0_0_8px_#F472B6]">viral</span>
      </span>
    ),
  },
  {
    value: "clean",
    label: "Clean",
    group: "Classic",
    sample: <span className="rounded-md bg-black/70 px-1.5 py-0.5 font-bold text-white">Go viral</span>,
  },
  {
    value: "minimal",
    label: "Minimal",
    group: "Classic",
    sample: (
      <span className="font-semibold text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
        Go <span className="opacity-50">viral</span>
      </span>
    ),
  },
];

const SWATCH_BACKDROP = "bg-[radial-gradient(120%_120%_at_30%_20%,#3a3f4b,#121318)]";
const CAPTION_COLORS = ["#FFE14D", "#4ADE80", "#335CFF", "#22D3EE", "#F472B6", "#FF5C5C", "#FFFFFF"];
const HOOK_LOOK_SWATCHES: { value: HookStyle; label: string; chip: string }[] = [
  { value: "card", label: "Card", chip: "bg-white text-[#0B0D12]" },
  {
    value: "dark",
    label: "Dark",
    chip: "bg-[#0B0D12]/90 text-white ring-1 ring-white/15",
  },
  { value: "brand", label: "Brand", chip: "bg-primary text-white" },
  {
    value: "outline",
    label: "Outline",
    chip: "text-white [paint-order:stroke_fill] [-webkit-text-stroke:2px_#000]",
  },
];

/** A sub-control inside a settings row: small label, optional value on the right. */
function Field({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-medium text-subtle">{label}</span>
        {value !== undefined && <span className="text-[12px] tabular-nums text-subtle">{value}</span>}
      </div>
      {children}
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      aria-label={label}
      className="voiceover-range"
      style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
    />
  );
}

const HOOK_MOTIONS: { value: HookMotion; label: string }[] = [
  { value: "pop", label: "Pop" },
  { value: "drop", label: "Drop" },
  { value: "fade", label: "Fade" },
  { value: "words", label: "Words" },
];
/** The swatch classes that play each entrance while hovered or selected (clip-swatch-* in globals.css). */
const MOTION_SWATCH: Record<Exclude<HookMotion, "words">, string> = {
  pop: "clip-swatch-pop",
  drop: "clip-swatch-drop",
  fade: "clip-swatch-fade",
};

/** A tiny hook in a look, its second word highlighted as the painter would, optionally playing an entrance. */
function HookChip({ style, color, motion }: { style: HookStyle; color: string; motion?: HookMotion }) {
  const look = HOOK_LOOK_SWATCHES.find((l) => l.value === style)!;
  const highlight = hookHighlight(style, color);
  const words = ["Go", "viral"];
  return (
    <span
      className={cn(
        "inline-block rounded-[5px] px-1.5 py-0.5 text-[11px] font-extrabold leading-none",
        look.chip,
        motion && motion !== "words" && MOTION_SWATCH[motion]
      )}
    >
      {words.map((word, i) => (
        <span
          key={word}
          className={cn(
            "inline-block",
            i > 0 && "ml-[0.28em]",
            i > 0 && highlight.marker && "rounded-[3px] px-[3px]",
            motion === "words" && "clip-swatch-rise"
          )}
          style={{
            ...(motion === "words" ? { animationDelay: `${i * 0.18}s` } : {}),
            ...(i > 0
              ? highlight.marker
                ? { backgroundColor: highlight.color, color: isLight(highlight.color) ? "#0B0D12" : "#FFFFFF" }
                : { color: highlight.color }
              : {}),
          }}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

/** The hook's words as chips, set in its font: tap one to highlight it (every copy of it). */
function HookWordPicker({
  settings,
  onChange,
}: {
  settings: ClipEditSettings;
  onChange: (patch: Partial<ClipEditSettings>) => void;
}) {
  const emphasis = settings.hookEmphasis;
  const highlight = hookHighlight(settings.hookStyle, settings.hookColor);
  const font = CAPTION_FONTS[settings.hookFont];
  const words = settings.hookText
    .split(/\s+/)
    .filter(Boolean)
    .map((text, index) => ({ text, index, key: wordKey(text) }))
    .filter((word) => word.key);
  return (
    <div
      role="group"
      aria-label="Highlight words"
      dir={isRtlText(settings.hookText) ? "rtl" : "ltr"}
      className="flex flex-wrap gap-1.5"
    >
      {words.map((word) => {
        const on = emphasis.includes(word.key);
        return (
          <button
            key={word.index}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange({ hookEmphasis: on ? emphasis.filter((k) => k !== word.key) : [...emphasis, word.key] })
            }
            style={{
              fontFamily: `${font.family}, sans-serif`,
              fontWeight: font.weights[font.weights.length - 1],
              ...(on
                ? { backgroundColor: highlight.color, color: isLight(highlight.color) ? "#0B0D12" : "#FFFFFF" }
                : {}),
            }}
            className={cn(
              "h-8 rounded-[9px] px-2.5 text-[13px] outline-none transition-[background-color,color,transform] focus-visible:ring-2 focus-visible:ring-primary/40 active:scale-95",
              on
                ? "shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]"
                : "bg-(--app-fill) text-heading hover:bg-(--app-fill-strong)"
            )}
          >
            {settings.hookUpper ? word.text.toUpperCase() : word.text}
          </button>
        );
      })}
    </div>
  );
}

/** A highlight color: the template's (or look's) own, or one of the swatches. */
function ColorChoice({
  label,
  autoLabel,
  value,
  onChange,
}: {
  label: string;
  autoLabel: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        role="radio"
        aria-checked={value === "auto"}
        onClick={() => onChange("auto")}
        className={cn(
          "h-7 rounded-full px-3 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
          value === "auto"
            ? "bg-heading text-surface dark:bg-white dark:text-[#0B0D12]"
            : "bg-(--app-fill) text-heading hover:bg-(--app-fill-strong)"
        )}
      >
        {autoLabel}
      </button>
      {CAPTION_COLORS.map((color) => {
        const selected = value === color;
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${label} ${color}`}
            onClick={() => onChange(color)}
            style={{ backgroundColor: color }}
            className={cn(
              "h-7 w-7 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)] outline-none ring-offset-2 ring-offset-surface transition-shadow focus-visible:ring-2 focus-visible:ring-primary/50 dark:ring-offset-[#18181b]",
              selected && "ring-2 ring-heading dark:ring-white"
            )}
          />
        );
      })}
    </div>
  );
}

/**
 * Each panel of the layouts the AI uses in this clip, zoomed (and put back)
 * from the sidebar: the preview moves them, and on a touch screen this is
 * where they zoom.
 */
function PanelZooms({
  layouts,
  settings,
  onChange,
}: {
  layouts: LayoutId[];
  settings: ClipEditSettings;
  onChange: (patch: Partial<ClipEditSettings>) => void;
}) {
  const touch = useMediaQuery("(pointer: coarse)");
  const correctable = layouts.filter((id): id is Exclude<LayoutId, "fit"> => id !== "fit");
  if (!correctable.length) return null;
  return (
    <Field label="Panels">
      <div className="space-y-3.5">
        {correctable.map((layout) => (
          <div key={layout} className="space-y-2">
            {correctable.length > 1 && (
              <div className="text-[11.5px] font-medium text-subtle">
                {LAYOUTS.find((option) => option.id === layout)?.label}
              </div>
            )}
            {PANEL_NAMES[layout].map((name, index) => {
              const adjust = panelAdjust(settings, layout, index);
              const set = (next: PanelAdjust) =>
                onChange({ framing: withPanelAdjust(settings.framing, layout, index, next) });
              const label = layout === "fill" ? "Zoom" : name;
              return (
                <div key={name} className="flex items-center gap-3">
                  <span className="w-[84px] shrink-0 truncate text-[13px] text-body">{label}</span>
                  <div className="min-w-0 flex-1">
                    <Slider
                      label={`${label} zoom`}
                      value={adjust.zoom}
                      min={PANEL_ZOOM_MIN}
                      max={3}
                      step={0.01}
                      onChange={(zoom) => set({ ...adjust, zoom })}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right font-mono text-[11.5px] tabular-nums text-subtle">
                    {Math.round(adjust.zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => set(NO_ADJUST)}
                    disabled={!isAdjusted(adjust)}
                    aria-label={`Put ${label.toLowerCase()} back to the AI's framing`}
                    title="Back to the AI's framing"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-subtle outline-none transition-colors hover:bg-(--app-fill) hover:text-heading focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-30"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        ))}
        <p className="text-[12px] leading-snug text-subtle">
          {touch
            ? "Drag a panel in the preview to move what it shows."
            : "Drag a panel in the preview to move what it shows. Pinch, or hold ⌘ or Ctrl and scroll, over it to zoom."}
        </p>
      </div>
    </Field>
  );
}

type LayoutChoice = LayoutId | "auto";

// Each choice's card: a still of the layout at work (people, a screen, a game),
// drawn with the panel split the export uses.
const LAYOUT_ART = "/tools/art/clipping/layouts";

/** What each choice does, under the picker. */
const LAYOUT_NOTES: Record<LayoutChoice, string> = {
  auto: "The AI reads the video and picks its layout: Gameplay for streams, Split for podcasts, Fill for vlogs.",
  fill: "Zooms in on the speaker and follows them, cutting to whoever talks.",
  fit: "The whole frame, over a blur of itself.",
  split: "Two people, one per panel. Shots with fewer use Fill.",
  three: "Three people: one on top, two below. Shots with fewer use Fill.",
  four: "Four people in a grid. Shots with fewer use Fill.",
  screen: "The speaker's webcam on top, their whole screen below.",
  gameplay: "The streamer's webcam on top, the game below.",
};

const ZOOM_NOTES: Record<ZoomStyle | "auto", string> = {
  auto: "Punchy for fast-cut vlogs, subtle for people talking.",
  off: "The framing holds; no punch-ins.",
  subtle: "Slow push-ins and gentle zooms on new thoughts.",
  punchy: "Hard zoom cuts on new phrases and key words, MrBeast-style.",
};

/** The layout as one choice: a fixed layout, or Auto (the AI picks from the kind of video). */
const choiceOf = (layouts: LayoutId[]): LayoutChoice => (layouts.length === 1 ? layouts[0] : "auto");

function LayoutPicker({
  value,
  onChange,
  disabled,
}: {
  value: LayoutId[];
  onChange: (value: LayoutId[]) => void;
  disabled?: boolean;
}) {
  const current = choiceOf(value);
  const choices: { id: LayoutChoice; label: string }[] = [{ id: "auto", label: "Auto" }, ...LAYOUTS];
  return (
    <div
      role="radiogroup"
      aria-label="Layout"
      className={cn("grid grid-cols-4 gap-x-2 gap-y-3", disabled && "pointer-events-none opacity-45")}
    >
      {choices.map((choice) => {
        const on = choice.id === current;
        return (
          <button
            key={choice.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(choice.id === "auto" ? [...ALL_LAYOUTS] : [choice.id])}
            className="group flex min-w-0 flex-col items-center gap-1.5 outline-none"
          >
            <span
              className={cn(
                "relative aspect-[3/4] w-full overflow-hidden rounded-[11px] bg-zinc-800 ring-offset-2 ring-offset-surface transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-primary/50 dark:ring-offset-[#18181b]",
                on
                  ? "ring-2 ring-primary"
                  : "ring-1 ring-black/10 group-hover:ring-black/30 dark:ring-white/10 dark:group-hover:ring-white/30"
              )}
            >
              <Image src={`${LAYOUT_ART}/${choice.id}.webp`} alt="" fill sizes="120px" className="object-cover" />
              {on && (
                <span className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-primary text-white shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                  <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                </span>
              )}
            </span>
            <span className={cn("max-w-full truncate text-[11.5px] font-medium", on ? "text-heading" : "text-subtle")}>
              {choice.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type PresetValue = Exclude<CaptionPosition, "custom">;
const POSITION_PRESETS: { value: PresetValue; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "middle", label: "Middle" },
  { value: "bottom", label: "Bottom" },
];
/** Captions also get Auto, which picks the spot from the layout. */
const CAPTION_PRESETS: { value: PresetValue; label: string }[] = [
  { value: "auto", label: "Auto" },
  ...POSITION_PRESETS,
];
const PAD_SIZES: Record<ClipAspect, { width: number; height: number }> = {
  "9:16": { width: 92, height: 164 },
  "1:1": { width: 128, height: 128 },
  "16:9": { width: 136, height: 77 },
};
/** The markers' widths on the pad, as fractions of it. */
const PAD_MARKER: Record<Movable, number> = { caption: 0.46, hook: 0.6 };
/** The hook's marker in each look: its box, and the ink of its words. */
const HOOK_MARKERS: Record<HookStyle, { box: string; ink: string }> = {
  card: { box: "bg-white", ink: "bg-[#0B0D12]" },
  dark: { box: "bg-[#0B0D12]", ink: "bg-white" },
  brand: { box: "bg-primary", ink: "bg-white" },
  outline: { box: "bg-black/30", ink: "bg-white" },
};

/** A frame with a bar where the preset puts the captions; Auto gets a sparkle. */
function PresetGlyph({ at }: { at: PresetValue }) {
  if (at === "auto")
    return (
      <span className="flex h-4 w-[11px] shrink-0 items-center justify-center">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
      </span>
    );
  return (
    <span className="relative h-4 w-[11px] shrink-0 rounded-[3px] border-[1.5px] border-current">
      <span
        className={cn(
          "absolute inset-x-[1.5px] h-[2px] rounded-full bg-current",
          at === "top" ? "top-[2px]" : at === "middle" ? "top-1/2 -translate-y-1/2" : "bottom-[2px]"
        )}
      />
    </span>
  );
}

/**
 * Where the captions or the hook sit: a small frame to drag them around in
 * (the apps' own buttons hatched, snapping to the center lines), beside the
 * presets. Using it lights the same guides up on the preview.
 */
function PlacementPad({
  what,
  settings,
  anchor,
  thumbnail,
  onPlacing,
  onChange,
}: {
  what: Movable;
  settings: ClipEditSettings;
  anchor: Point | null;
  thumbnail: string | null;
  onPlacing: (placing: Movable | null) => void;
  onChange: (patch: Partial<ClipEditSettings>) => void;
}) {
  const [snap, setSnap] = useState<{ x: boolean; y: boolean } | null>(null);
  const using = useRef({ hover: false, focus: false, drag: false });
  const mark = (patch: Partial<typeof using.current>) => {
    Object.assign(using.current, patch);
    const u = using.current;
    onPlacing(u.hover || u.focus || u.drag ? what : null);
  };
  useEffect(() => () => onPlacing(null), [onPlacing]);

  const position = positionOf(settings, what);
  const presetY = what === "caption" ? CAPTION_PRESET_Y : HOOK_PRESET_Y;
  const spot: Point = customSpot(settings, what) ??
    anchor ?? { x: 0.5, y: presetY[position === "custom" ? "top" : position === "auto" ? "bottom" : position] };
  const setPosition = (value: CaptionPosition) =>
    onChange(what === "caption" ? { captionPosition: value } : value === "auto" ? {} : { hookPosition: value });
  const size = PAD_SIZES[settings.aspect];
  const markerWidth = PAD_MARKER[what];
  const half = markerWidth / 2;
  const noun = what === "caption" ? "captions" : "hook";

  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const pad = event.currentTarget;
    pad.setPointerCapture(event.pointerId);
    pad.focus({ preventScroll: true });
    const rect = pad.getBoundingClientRect();
    const at = (e: { clientX: number; clientY: number }) => ({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
    // Grabbing the marker moves it from where it was grabbed; anywhere else, it jumps there.
    const start = at(event);
    const grip = (event.target as HTMLElement).closest("[data-marker]")
      ? { x: start.x - spot.x, y: start.y - spot.y }
      : { x: 0, y: 0 };
    const apply = (e: { clientX: number; clientY: number }) => {
      const p = at(e);
      const next = moveTo(what, p.x - grip.x, p.y - grip.y, true);
      setSnap({ x: next.snapX, y: next.snapY });
      onChange(next.patch);
    };
    mark({ drag: true });
    if (!grip.x && !grip.y) apply(event);
    const up = () => {
      pad.removeEventListener("pointermove", apply);
      pad.removeEventListener("pointerup", up);
      pad.removeEventListener("pointercancel", up);
      setSnap(null);
      mark({ drag: false });
    };
    pad.addEventListener("pointermove", apply);
    pad.addEventListener("pointerup", up);
    pad.addEventListener("pointercancel", up);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-start gap-4">
        <div
          role="slider"
          tabIndex={0}
          aria-label={what === "caption" ? "Caption position" : "Hook position"}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(spot.y * 100)}
          aria-valuetext={`${Math.round(spot.x * 100)}% across, ${Math.round(spot.y * 100)}% down`}
          onPointerDown={drag}
          onPointerEnter={() => mark({ hover: true })}
          onPointerLeave={() => mark({ hover: false })}
          onFocus={() => mark({ focus: true })}
          onBlur={() => mark({ focus: false })}
          onKeyDown={(event) => {
            const step = nudgeFor(event);
            if (!step) return;
            event.preventDefault();
            onChange(moveTo(what, spot.x + step.x, spot.y + step.y, false).patch);
          }}
          style={{ width: size.width, height: size.height }}
          className="relative shrink-0 cursor-crosshair touch-none overflow-hidden rounded-[12px] bg-[#16181D] shadow-[0_1px_2px_rgba(16,24,40,0.12)] outline-none ring-1 ring-black/10 transition-shadow focus-visible:ring-2 focus-visible:ring-primary/60 dark:ring-white/10"
        >
          {thumbnail && (
            <span
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-45"
              style={{ backgroundImage: `url(${thumbnail})` }}
            />
          )}
          {settings.aspect === "9:16" &&
            APP_UI_ZONES.map((zone, i) => (
              <span
                key={i}
                className={cn("pointer-events-none absolute", SAFE_ZONE_FILL)}
                style={{
                  left: `${zone.x * 100}%`,
                  top: `${zone.y * 100}%`,
                  width: `${zone.w * 100}%`,
                  height: `${zone.h * 100}%`,
                }}
              />
            ))}
          {/* the center lines, lit while the marker is snapped to them */}
          <span
            className={cn(
              "pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors",
              snap?.x ? "bg-primary" : "bg-white/[0.12]"
            )}
          />
          <span
            className={cn(
              "pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 transition-colors",
              snap?.y ? "bg-primary" : "bg-white/[0.12]"
            )}
          />
          <span
            data-marker
            className={cn(
              "absolute flex -translate-x-1/2 -translate-y-1/2 cursor-grab items-center gap-[3px] ring-1 active:cursor-grabbing",
              what === "caption"
                ? "h-[14px] rounded-[5px] bg-black/60 px-[5px] backdrop-blur-sm"
                : cn(
                    "h-[17px] rounded-[5px] px-[6px] shadow-[0_2px_6px_rgba(0,0,0,0.35)]",
                    HOOK_MARKERS[settings.hookStyle].box
                  ),
              position === "custom" ? "ring-primary" : "ring-white/35",
              !snap && "transition-[left,top] duration-200 ease-out"
            )}
            style={{
              left: `${Math.min(1 - half, Math.max(half, spot.x)) * 100}%`,
              top: `${spot.y * 100}%`,
              width: `${markerWidth * 100}%`,
            }}
          >
            {what === "caption" ? (
              <>
                <span className="h-[4px] flex-1 rounded-full bg-white" />
                <span
                  className="h-[4px] flex-1 rounded-full"
                  style={{ backgroundColor: settings.captionColor === "auto" ? "#FFE14D" : settings.captionColor }}
                />
                <span className="h-[4px] flex-1 rounded-full bg-white" />
              </>
            ) : (
              <>
                <span className={cn("h-[4px] flex-1 rounded-full", HOOK_MARKERS[settings.hookStyle].ink)} />
                <span
                  className="h-[4px] flex-1 rounded-full"
                  style={{ backgroundColor: hookHighlight(settings.hookStyle, settings.hookColor).color }}
                />
                <span className={cn("h-[4px] flex-1 rounded-full", HOOK_MARKERS[settings.hookStyle].ink)} />
              </>
            )}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div
            role="radiogroup"
            aria-label={what === "caption" ? "Caption position presets" : "Hook position presets"}
            className="flex flex-col gap-[3px] rounded-[10px] bg-(--app-fill) p-[3px] nest-r-10 nest-p-0.75"
          >
            {(what === "caption" ? CAPTION_PRESETS : POSITION_PRESETS).map((preset) => {
              const on = position === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPosition(preset.value)}
                  className={cn(
                    "flex h-8 items-center gap-2.5 rounded-nested-8 px-2.5 text-[13px] font-medium outline-none transition-[color,background-color,box-shadow] focus-visible:ring-2 focus-visible:ring-primary/40",
                    on
                      ? "bg-surface text-heading shadow-[0_1px_2px_rgba(16,24,40,0.1),0_0_0_0.5px_rgba(16,24,40,0.06)] dark:bg-white/[0.1] dark:shadow-none"
                      : "text-subtle hover:text-heading"
                  )}
                >
                  <PresetGlyph at={preset.value} />
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="flex h-7 items-center justify-between gap-2 pl-1">
            <span className="flex gap-2.5 font-mono text-[11.5px] tabular-nums text-subtle">
              <span>
                X <span className="text-heading">{Math.round(spot.x * 100)}</span>
              </span>
              <span>
                Y <span className="text-heading">{Math.round(spot.y * 100)}</span>
              </span>
            </span>
            {position === "custom" && (
              <button
                type="button"
                onClick={() => setPosition(what === "caption" ? "auto" : "top")}
                className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-heading transition-colors hover:bg-(--app-fill)"
              >
                <RotateCw className="h-3 w-3" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="text-[12px] leading-snug text-subtle">
        {what === "caption" &&
          position === "auto" &&
          "Auto puts captions on the seam of Gameplay, ScreenShare and Split layouts, and low on the rest. "}
        Drag the {noun} on the preview or in the frame, or a corner on the preview to resize.
        <span className="[@media(pointer:coarse)]:hidden"> Arrow keys nudge, Shift for bigger steps.</span>
        {settings.aspect === "9:16" && " Hatched areas sit under the app's buttons."}
      </p>
    </div>
  );
}

function ClipSettingsPanel({
  tab,
  thumbnailUrl,
  clip,
  settings,
  track,
  words,
  audio,
  background,
  onBackground,
  anchors,
  onPlacing,
  onChange,
}: {
  tab: SettingsTab;
  thumbnailUrl: string | null;
  clip: ClipMoment;
  settings: ClipEditSettings;
  track: TrackState | undefined;
  words: TranscriptWord[];
  audio: Waveform | null;
  background: ClipWorkspace["background"];
  onBackground: (file: File | null) => void;
  anchors: Record<Movable, Point | null>;
  onPlacing: (placing: Movable | null) => void;
  onChange: (patch: Partial<ClipEditSettings>) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [backgroundError, setBackgroundError] = useState<string | null>(null);
  // The style to bring back when captions are switched on again.
  const [lastCaptions, setLastCaptions] = useState<Exclude<CaptionTemplate, "off">>(
    settings.captions === "off" ? "hormozi" : settings.captions
  );
  const captionsOn = settings.captions !== "off";
  const length = settings.end - settings.start;
  const kept = useMemo(
    () => rangesDuration(keepRanges(words, settings.start, settings.end, true, audio)),
    [words, settings.start, settings.end, audio]
  );

  const found = track?.track;
  const { aspect, reframe, layouts, camera, bottomVideo, zoom, start, end, removePauses } = settings;
  const plan = useMemo(
    () =>
      planFor(
        found,
        { aspect, reframe, layouts, camera, bottomVideo, zoom, start, end, removePauses },
        words,
        clip.keywords,
        audio
      ),
    [found, aspect, reframe, layouts, camera, bottomVideo, zoom, start, end, removePauses, words, clip.keywords, audio]
  );
  const layoutHint =
    track?.status === "running" || track?.status === "waiting"
      ? "Reading the video…"
      : track?.status === "error"
        ? "Face tracking unavailable"
        : plan?.style
          ? `AI picked ${CLIP_STYLES[plan.style].label}`
          : plan?.used.length && plan.used.some((id) => id !== layouts[0])
            ? `Used ${plan.used.map((id) => LAYOUTS.find((l) => l.id === id)?.label).join(", ")}`
            : found && !found.faces
              ? "No faces found"
              : null;
  // What the AI saw, under the picker while Auto is on.
  const autoNote = plan?.style
    ? `Detected ${CLIP_STYLES[plan.style].why}. Pick a layout to override it.`
    : LAYOUT_NOTES.auto;

  return (
    <div className="divide-y divide-hairline">
      {tab === "hook" && (
        <>
          <Row
            label="Hook title"
            hint={settings.hookSeconds > 0 ? `First ${settings.hookSeconds} seconds` : "Whole clip"}
          >
            <ToggleRow
              label="Show a hook"
              description="Big text that stops the scroll."
              checked={settings.hookTitle}
              onChange={(hookTitle) => onChange({ hookTitle })}
            />
            {settings.hookTitle && (
              <>
                <input
                  value={settings.hookText}
                  dir="auto"
                  maxLength={80}
                  onChange={(event) => onChange({ hookText: event.target.value })}
                  placeholder="He lost everything in 24 hours"
                  aria-label="Hook text"
                  className={INPUT}
                />
                {settings.hookText.trim() && (
                  <Field label="Highlight words" value="Tap to color">
                    <HookWordPicker settings={settings} onChange={onChange} />
                  </Field>
                )}
                <Field label="Highlight color">
                  <ColorChoice
                    label="Hook highlight color"
                    autoLabel="Auto"
                    value={settings.hookColor}
                    onChange={(hookColor) => onChange({ hookColor })}
                  />
                </Field>
              </>
            )}
          </Row>

          {settings.hookTitle && (
            <>
              <Row label="Look">
                <Field label="Style">
                  <div role="radiogroup" aria-label="Hook style" className="grid grid-cols-4 gap-2">
                    {HOOK_LOOK_SWATCHES.map((look) => {
                      const selected = settings.hookStyle === look.value;
                      return (
                        <button
                          key={look.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => onChange({ hookStyle: look.value })}
                          className="group flex flex-col items-center gap-1.5 outline-none"
                        >
                          <span
                            className={cn(
                              "flex h-11 w-full items-center justify-center rounded-[10px] ring-offset-2 ring-offset-surface transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-primary/50 dark:ring-offset-[#18181b]",
                              SWATCH_BACKDROP,
                              selected
                                ? "ring-2 ring-primary"
                                : "ring-1 ring-black/5 group-hover:ring-black/20 dark:ring-white/10 dark:group-hover:ring-white/25"
                            )}
                          >
                            <HookChip style={look.value} color={settings.hookColor} />
                          </span>
                          <span className={cn("text-[12px] font-medium", selected ? "text-heading" : "text-subtle")}>
                            {look.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <Field label="Font">
                  <FontSelect
                    label="Hook font"
                    value={settings.hookFont}
                    onChange={(hookFont) => onChange({ hookFont })}
                  />
                </Field>
                <Field label="Size" value={`${Math.round(settings.hookSize * 100)}%`}>
                  <Slider
                    label="Hook size"
                    value={settings.hookSize}
                    min={SIZE_MIN}
                    max={SIZE_MAX}
                    step={0.01}
                    onChange={(hookSize) => onChange({ hookSize })}
                  />
                </Field>
                <Field label="Case">
                  <Segmented<string>
                    label="Hook case"
                    value={settings.hookUpper ? "caps" : "typed"}
                    onChange={(value) => onChange({ hookUpper: value === "caps" })}
                    options={[
                      { value: "typed", label: "As typed" },
                      { value: "caps", label: "ALL CAPS" },
                    ]}
                  />
                </Field>
              </Row>

              <Row label="Animation">
                <Field label="Entrance">
                  <div role="radiogroup" aria-label="Hook entrance" className="grid grid-cols-4 gap-2">
                    {HOOK_MOTIONS.map((motion) => {
                      const selected = settings.hookMotion === motion.value;
                      return (
                        <button
                          key={motion.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => onChange({ hookMotion: motion.value })}
                          className="clip-swatch group flex flex-col items-center gap-1.5 outline-none"
                        >
                          <span
                            className={cn(
                              "flex h-11 w-full items-center justify-center overflow-hidden rounded-[10px] ring-offset-2 ring-offset-surface transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-primary/50 dark:ring-offset-[#18181b]",
                              SWATCH_BACKDROP,
                              selected
                                ? "ring-2 ring-primary"
                                : "ring-1 ring-black/5 group-hover:ring-black/20 dark:ring-white/10 dark:group-hover:ring-white/25"
                            )}
                          >
                            <HookChip style={settings.hookStyle} color={settings.hookColor} motion={motion.value} />
                          </span>
                          <span className={cn("text-[12px] font-medium", selected ? "text-heading" : "text-subtle")}>
                            {motion.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <Field label="On screen">
                  <Segmented<string>
                    label="Hook duration"
                    value={String(settings.hookSeconds)}
                    onChange={(value) => onChange({ hookSeconds: Number(value) })}
                    options={[
                      { value: "2", label: "2s" },
                      { value: "3", label: "3s" },
                      { value: "5", label: "5s" },
                      { value: "8", label: "8s" },
                      { value: "0", label: "Always" },
                    ]}
                  />
                </Field>
              </Row>

              <Row label="Position">
                <PlacementPad
                  what="hook"
                  settings={settings}
                  anchor={anchors.hook}
                  thumbnail={thumbnailUrl}
                  onPlacing={onPlacing}
                  onChange={onChange}
                />
              </Row>
            </>
          )}
        </>
      )}

      {tab === "video" && (
        <>
          <Row label="Format">
            <Segmented<ClipAspect>
              label="Aspect ratio"
              value={settings.aspect}
              onChange={(aspect) => onChange({ aspect })}
              options={[
                { value: "9:16", label: "9:16" },
                { value: "1:1", label: "1:1" },
                { value: "16:9", label: "16:9" },
              ]}
            />
          </Row>

          <Row label="Layout" hint={settings.reframe === "auto" && settings.aspect !== "16:9" ? layoutHint : null}>
            {settings.aspect === "16:9" ? (
              <p className="text-[12px] leading-snug text-subtle">Landscape keeps the whole frame.</p>
            ) : (
              <>
                <Segmented<ClipEditSettings["reframe"]>
                  label="Framing"
                  value={settings.reframe}
                  onChange={(reframe) => onChange({ reframe })}
                  options={[
                    { value: "auto", label: "AI framing" },
                    { value: "manual", label: "Manual crop" },
                  ]}
                />
                {settings.reframe === "auto" ? (
                  <>
                    <Field label="Pick one">
                      <LayoutPicker
                        value={settings.layouts}
                        onChange={(layouts) => onChange({ layouts })}
                        disabled={settings.bottomVideo}
                      />
                      <p className="text-[12px] leading-snug text-subtle">
                        {settings.bottomVideo
                          ? "Off while the bottom video is on: the clip fills the top half."
                          : choiceOf(settings.layouts) === "auto"
                            ? autoNote
                            : LAYOUT_NOTES[choiceOf(settings.layouts)]}
                      </p>
                    </Field>
                    <Field label="Camera">
                      <Segmented<CameraMode>
                        label="Camera"
                        value={settings.camera}
                        onChange={(camera) => onChange({ camera })}
                        options={[
                          { value: "smooth", label: "Smooth" },
                          { value: "follow", label: "Follow" },
                        ]}
                      />
                      <p className="text-[12px] leading-snug text-subtle">
                        {settings.camera === "smooth"
                          ? "Holds still and pans like a camera operator. Cuts to whoever is speaking."
                          : "Stays locked on each person as they move. Cuts to whoever is speaking."}
                      </p>
                    </Field>
                    {(plan
                      ? plan.used.includes("fill") && plan.style !== "gameplay" && plan.style !== "screen"
                      : !["gameplay", "screen", "fit"].includes(choiceOf(settings.layouts))) && (
                      <Field label="Zooms">
                        <Segmented<ZoomStyle | "auto">
                          label="Zooms"
                          value={settings.zoom}
                          onChange={(zoom) => onChange({ zoom })}
                          options={[
                            { value: "auto", label: "Auto" },
                            { value: "off", label: "Off" },
                            { value: "subtle", label: "Subtle" },
                            { value: "punchy", label: "Punchy" },
                          ]}
                        />
                        <p className="text-[12px] leading-snug text-subtle">{ZOOM_NOTES[settings.zoom]}</p>
                      </Field>
                    )}
                    {plan && !settings.bottomVideo && (
                      <PanelZooms layouts={plan.used} settings={settings} onChange={onChange} />
                    )}
                  </>
                ) : (
                  <Field label="Position" value={`${Math.round(settings.focusX * 100)}%`}>
                    <Slider
                      label="Horizontal framing"
                      value={settings.focusX}
                      min={0}
                      max={1}
                      step={0.01}
                      onChange={(focusX) => onChange({ focusX })}
                    />
                  </Field>
                )}
              </>
            )}
          </Row>

          {settings.aspect !== "16:9" && (
            <Row
              label="Bottom video"
              action={
                <Switch
                  checked={settings.bottomVideo}
                  onCheckedChange={(bottomVideo) =>
                    onChange({
                      bottomVideo,
                      // Auto already moves to the seam.
                      ...(bottomVideo && settings.captionPosition !== "auto"
                        ? { captionPosition: "middle" as const }
                        : {}),
                    })
                  }
                  size="sm"
                  label="Bottom video"
                />
              }
            >
              {!settings.bottomVideo ? (
                <p className="text-[12px] leading-snug text-subtle">
                  Your clip on top, gameplay or a satisfying loop below.
                </p>
              ) : (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      if (file.size > BACKGROUND_MAX_BYTES) {
                        setBackgroundError("Pick a video under 300 MB.");
                        return;
                      }
                      setBackgroundError(null);
                      onBackground(file);
                    }}
                  />
                  {background ? (
                    <div className="flex items-center gap-2 rounded-[10px] bg-(--app-fill) py-1.5 pl-3 pr-1.5 nest-r-10 nest-p-1.5">
                      <span className="min-w-0 flex-1 truncate text-[13px] text-heading">{background.name}</span>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="h-7 rounded-md px-2.5 text-[12px] font-medium text-heading hover:bg-(--app-fill-strong)"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => onBackground(null)}
                        aria-label="Remove bottom video"
                        className="flex h-7 w-7 items-center justify-center rounded-nested-6 text-subtle hover:bg-(--app-fill-strong) hover:text-heading"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="flex h-10 items-center justify-center gap-2 rounded-[10px] border border-dashed border-hairline text-[13px] font-medium text-heading transition-colors hover:bg-(--app-fill)"
                    >
                      <Upload className="h-4 w-4" /> Upload a video
                    </button>
                  )}
                  <p className={cn("text-[12px] leading-snug", backgroundError ? "text-danger" : "text-subtle")}>
                    {backgroundError ??
                      "Plays muted under your clip, on a loop. Without one, a blurred copy fills the space."}
                  </p>
                </>
              )}
            </Row>
          )}
        </>
      )}

      {tab === "captions" && (
        <Row
          label="Captions"
          action={
            <Switch
              checked={captionsOn}
              onCheckedChange={(on) => onChange({ captions: on ? lastCaptions : "off" })}
              size="sm"
              label="Captions"
            />
          }
        >
          {captionsOn ? (
            <>
              {(["Animated", "Classic"] as const).map((group) => (
                <Field key={group} label={group}>
                  <div
                    role="radiogroup"
                    aria-label={`${group} caption styles`}
                    className="grid grid-cols-3 gap-x-2.5 gap-y-3"
                  >
                    {TEMPLATE_SWATCHES.filter((swatch) => swatch.group === group).map((swatch) => {
                      const selected = settings.captions === swatch.value;
                      return (
                        <button
                          key={swatch.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setLastCaptions(swatch.value);
                            onChange({ captions: swatch.value });
                          }}
                          className="clip-swatch group flex flex-col items-center gap-2 outline-none"
                        >
                          <span
                            className={cn(
                              "flex h-[52px] w-full items-center justify-center overflow-hidden rounded-[12px] px-1 text-[13px] leading-none ring-offset-2 ring-offset-surface transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-primary/50 dark:ring-offset-[#18181b]",
                              SWATCH_BACKDROP,
                              selected
                                ? "ring-2 ring-primary"
                                : "ring-1 ring-black/5 group-hover:ring-black/20 dark:ring-white/10 dark:group-hover:ring-white/25"
                            )}
                          >
                            {swatch.sample}
                          </span>
                          <span className={cn("text-[12px] font-medium", selected ? "text-heading" : "text-subtle")}>
                            {swatch.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Field>
              ))}
              <Field label="Font">
                <FontSelect
                  label="Caption font"
                  value={settings.captionFont}
                  onChange={(captionFont) => onChange({ captionFont })}
                  withAuto
                  autoFont={captionsOn ? CAPTION_TEMPLATES[settings.captions as Exclude<CaptionTemplate, "off">].font : undefined}
                />
              </Field>
              <Field label="Size" value={`${Math.round(settings.captionSize * 100)}%`}>
                <Slider
                  label="Caption size"
                  value={settings.captionSize}
                  min={SIZE_MIN}
                  max={SIZE_MAX}
                  step={0.01}
                  onChange={(captionSize) => onChange({ captionSize })}
                />
              </Field>
              <Field label="Words at a time">
                <Segmented<string>
                  label="Words at a time"
                  value={String(settings.captionWords)}
                  onChange={(value) => onChange({ captionWords: Number(value) })}
                  options={[
                    { value: "0", label: "Auto" },
                    { value: "1", label: "One" },
                    { value: "2", label: "Two" },
                    { value: "3", label: "Three" },
                  ]}
                />
              </Field>
              {captionTakesColor(settings.captions) && (
                <Field label="Highlight">
                  <ColorChoice
                    label="Highlight color"
                    autoLabel="Template"
                    value={settings.captionColor}
                    onChange={(captionColor) => onChange({ captionColor })}
                  />
                </Field>
              )}
              <Field label="Position">
                <PlacementPad
                  what="caption"
                  settings={settings}
                  anchor={anchors.caption}
                  thumbnail={thumbnailUrl}
                  onPlacing={onPlacing}
                  onChange={onChange}
                />
              </Field>
              <ToggleRow
                label="Emojis"
                description={
                  clip.emojis?.length
                    ? `Pops ${clip.emojis.map((e) => e.emoji).join(" ")} on key words.`
                    : "None picked for this clip."
                }
                checked={settings.emojis}
                onChange={(emojis) => onChange({ emojis })}
              />
            </>
          ) : (
            <p className="text-[12px] leading-snug text-subtle">No captions on this clip.</p>
          )}
        </Row>
      )}

      {tab === "video" && (
        <Row label="Jump cuts">
          <ToggleRow
            label="Remove pauses"
            description={
              length - kept > 0.5
                ? `Cuts silences and "um"s: ${length.toFixed(0)}s becomes ${kept.toFixed(0)}s.`
                : "This clip has almost no dead air."
            }
            checked={settings.removePauses}
            onChange={(removePauses) => onChange({ removePauses })}
          />
        </Row>
      )}
    </div>
  );
}

/** Seconds of kept footage before source time `t` (the output timeline). */
function outputTimeAt(ranges: [number, number][], t: number): number {
  let total = 0;
  for (const [a, b] of ranges) {
    if (t <= a) break;
    total += Math.min(t, b) - a;
  }
  return total;
}

/**
 * The live preview: the source plays in a hidden <video> (the split screen's
 * bottom video in another), and the shared painter draws every frame --
 * reframe, captions, hook and jump cuts included.
 */
function ClipPreview({
  clip,
  source,
  track,
  background,
  settings,
  words,
  thumbnailUrl,
  focus,
  placing,
  compact,
  onAnchor,
  onRetry,
  onChange,
}: {
  clip: ClipMoment;
  source: SourceState | undefined;
  track: TrackState | undefined;
  background: string | null;
  settings: ClipEditSettings;
  words: TranscriptWord[];
  thumbnailUrl: string | null;
  /** The one the open settings tab is about: its handle shows whenever the stage is hovered. */
  focus: Movable;
  /** Its position pad is in use: show it (even when not on screen now) and the app's safe zones. */
  placing: Movable | null;
  /** Phones, with the settings sheet open: just the picture, no transport. */
  compact: boolean;
  onAnchor: (what: Movable, anchor: Point | null) => void;
  onRetry: () => void;
  onChange: (patch: Partial<ClipEditSettings>) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const backgroundRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const painterRef = useRef<ReturnType<typeof createFramePainter> | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(settings.start);
  const ready = source?.status === "ready" && Boolean(source.url);
  const reframing = usesTracking(settings) && !settings.bottomVideo;
  // The AI frames this clip from its face track: the picture waits behind the
  // loader until it's in, so it never shows a plain crop that then jumps.
  const tracking = ready && reframing && (track?.status === "waiting" || track?.status === "running");
  const playable = ready && !tracking;
  const offset = source?.source?.offset ?? 0;
  const size = PREVIEW_SIZES[settings.aspect];
  const {
    start,
    end,
    captions: template,
    captionWords,
    removePauses,
    aspect,
    layouts,
    reframe,
    bottomVideo,
    camera,
    zoom,
  } = settings;
  const captions = useMemo(
    () => prepareCaptions(words, { start, end, captions: template, captionWords }, clip),
    [words, start, end, template, captionWords, clip]
  );
  const waveform = useWaveform(source?.source);
  const ranges = useMemo(
    () => keepRanges(words, start, end, removePauses, waveform),
    [words, start, end, removePauses, waveform]
  );
  const outputLength = rangesDuration(ranges);
  const subject = track?.track;
  const path = useMemo(
    () => (subject ? cameraPath(subject, cropAspectFor({ aspect, bottomVideo }), camera) : null),
    [subject, aspect, bottomVideo, camera]
  );
  const plan = useMemo(
    () =>
      planFor(
        subject,
        { aspect, reframe, layouts, camera, bottomVideo, zoom, start, end, removePauses },
        words,
        clip.keywords,
        waveform
      ),
    [
      subject,
      aspect,
      reframe,
      layouts,
      camera,
      bottomVideo,
      zoom,
      start,
      end,
      removePauses,
      words,
      clip.keywords,
      waveform,
    ]
  );
  const [liveLayout, setLiveLayout] = useState<LayoutId | null>(null);

  // Moving the captions and the hook: handles the painter places over them
  // each frame, dragged (or nudged with the arrow keys) to a custom spot.
  const captionHandle = useRef<HTMLDivElement>(null);
  const hookHandle = useRef<HTMLDivElement>(null);
  const placement = useRef<FramePlacement | null>(null);
  const reported = useRef<Record<Movable, Point | null>>({ caption: null, hook: null });
  const hovering = useRef(false);
  /** What's being dragged or resized, read by the painter. */
  const draggingRef = useRef<Movable | null>(null);
  const [dragging, setDragging] = useState<Movable | null>(null);
  const [resizing, setResizing] = useState<Movable | null>(null);
  const [snap, setSnap] = useState({ x: false, y: false });
  // Sliding the picture sideways in Fill: whether this frame can, and while it's dragged,
  // the crop shown (for the ghost of the whole source around the stage and the navigator).
  const ghostRef = useRef<HTMLCanvasElement>(null);
  const panningRef = useRef(false);
  const [panning, setPanning] = useState(false);
  const [panCrop, setPanCrop] = useState<FrameCrop | null>(null);
  const [canPan, setCanPan] = useState(false);
  /** When a pan ended, so the click that ends it doesn't also play. */
  const panEnded = useRef(0);
  // Correcting the AI's panels (Gameplay's webcam and game, a Split's people,
  // Fill's frame): the panels on screen, kept only when their places change,
  // the one under the pointer, and the one being moved (fresh each frame, for
  // the navigator). A pinch's zoom runs ahead of the repaint in zoomedRef.
  const [panels, setPanels] = useState<PanelPlacement[]>([]);
  const panelsKey = useRef("");
  const [hoveredPanel, setHoveredPanel] = useState<number | null>(null);
  const movingPanelRef = useRef<number | null>(null);
  const [movingPanel, setMovingPanel] = useState<PanelPlacement | null>(null);
  const zoomedRef = useRef<{ key: string; zoom: number; at: number } | null>(null);
  const [captionCovered, setCaptionCovered] = useState(false);
  const [hookCovered, setHookCovered] = useState(false);
  // No hover on a touch screen: a paused preview shows what can be moved instead.
  const touch = useMediaQuery("(pointer: coarse)");

  const latest = useRef({ settings, captions, offset, ranges, path, plan, placing, focus, touch, onAnchor, onChange });
  const paint = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2 || !video.videoWidth) return;
    painterRef.current ??= createFramePainter(canvas);
    const {
      settings: s,
      captions: c,
      offset: o,
      ranges: r,
      path: p,
      plan: l,
      placing: pl,
      focus: f,
      touch: tt,
      onAnchor: report,
    } = latest.current;
    const bg = backgroundRef.current;
    const t = video.currentTime + o;
    const scene = sceneAt(l, t);
    setLiveLayout(scene?.layout ?? null);
    const paused = video.paused;
    const wants = (what: Movable) =>
      pl === what || draggingRef.current === what || (f === what && (hovering.current || tt) && paused);
    const placed = painterRef.current({
      source: video,
      sourceWidth: video.videoWidth,
      sourceHeight: video.videoHeight,
      settings: s,
      captions: c,
      time: t,
      clipTime: outputTimeAt(r, t),
      center: centerAt(p, t),
      scene,
      background: bg && bg.readyState >= 2 ? { image: bg, width: bg.videoWidth, height: bg.videoHeight } : null,
      // Something to grab between lines and past the hook's time, unless it's playing untouched.
      placingCaption: wants("caption"),
      placingHook: wants("hook"),
    });
    placement.current = placed;
    setCanPan(placed.crop !== null);
    const key = placed.panels
      .map((p) => `${p.layout}${p.index}:${[p.rect.x, p.rect.y, p.rect.w, p.rect.h].map((v) => v.toFixed(3))}`)
      .join("|");
    if (key !== panelsKey.current) {
      panelsKey.current = key;
      setPanels(placed.panels);
    }
    if (movingPanelRef.current !== null) setMovingPanel(placed.panels[movingPanelRef.current] ?? null);
    if (panningRef.current && placed.crop) {
      setPanCrop(placed.crop);
      const ghost = ghostRef.current;
      ghost?.getContext("2d")?.drawImage(video, 0, 0, ghost.width, ghost.height);
    }
    const frame = (box: CaptionBox | null | undefined): Box | null =>
      box
        ? {
            x: box.x / canvas.width,
            y: box.y / canvas.height,
            width: box.width / canvas.width,
            height: box.height / canvas.height,
          }
        : null;
    const captionBox = frame(placed.caption.box);
    const hookBox = frame(placed.hook?.box);
    placeHandle(captionHandle.current, captionBox);
    placeHandle(hookHandle.current, hookBox);
    const vertical = s.aspect === "9:16";
    setCaptionCovered(Boolean(vertical && captionBox && behindAppUi(captionBox)));
    setHookCovered(Boolean(vertical && hookBox && behindAppUi(hookBox)));
    for (const [what, anchor] of [
      ["caption", placed.caption.anchor],
      ["hook", placed.hook?.anchor ?? null],
    ] as const) {
      const last = reported.current[what];
      const moved =
        anchor && last ? Math.abs(anchor.x - last.x) > 0.001 || Math.abs(anchor.y - last.y) > 0.001 : anchor !== last;
      if (moved) {
        reported.current[what] = anchor;
        report(what, anchor);
      }
    }
  }, []);

  useEffect(() => {
    latest.current = { settings, captions, offset, ranges, path, plan, placing, focus, touch, onAnchor, onChange };
    paint();
  }, [settings, captions, offset, ranges, path, plan, placing, focus, touch, onAnchor, onChange, paint]);

  const fontKey = fontsFor(settings, words).join();
  useEffect(() => {
    void loadCaptionFonts(fontKey.split(",") as CaptionFont[]).then(paint);
  }, [fontKey, paint]);

  // A trim moves the playhead back into the clip.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;
    const local = video.currentTime + offset;
    if (local < start || local > end) video.currentTime = Math.max(0, start - offset);
  }, [start, end, offset, ready]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let shown = -1;
    const step = () => {
      const video = videoRef.current;
      if (!video) return;
      const { offset: o, ranges: r } = latest.current;
      const t = video.currentTime + o;
      // Jump cuts: skip the gaps, loop at the end.
      if (r.length && !r.some(([a, b]) => t >= a - 0.02 && t < b)) {
        const next = r.find(([a]) => a > t);
        video.currentTime = Math.max(0, (next ?? r[0])[0] - o);
      }
      paint();
      const rounded = Math.round(t * 10) / 10;
      if (rounded !== shown) {
        shown = rounded;
        setTime(rounded);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, paint]);

  // Nothing plays behind the loader.
  useEffect(() => {
    if (tracking) videoRef.current?.pause();
  }, [tracking]);

  const toggle = () => {
    const video = videoRef.current;
    if (!video || !playable) return;
    if (video.paused) {
      void video
        .play()
        .then(() => {
          setPlaying(true);
          void backgroundRef.current?.play().catch(() => {});
        })
        .catch(() => setPlaying(false));
    } else {
      video.pause();
      backgroundRef.current?.pause();
      setPlaying(false);
    }
  };

  /** Where it is now, as fractions of the frame: its custom spot, or where the preset put it. */
  const centerOf = (what: Movable): Point | null =>
    customSpot(settings, what) ??
    (what === "caption" ? placement.current?.caption.anchor : placement.current?.hook?.anchor) ??
    null;

  /** Arrow keys move it; + and - resize it. */
  const onHandleKey = (what: Movable, event: React.KeyboardEvent) => {
    const grow = event.key === "+" || event.key === "=" ? 0.05 : event.key === "-" || event.key === "_" ? -0.05 : 0;
    if (grow) {
      event.preventDefault();
      onChange(resizeTo(what, sizeOf(settings, what) + grow));
      return;
    }
    const step = nudgeFor(event);
    const from = centerOf(what);
    if (!step || !from) return;
    event.preventDefault();
    onChange(moveTo(what, from.x + step.x, from.y + step.y, false).patch);
  };

  /**
   * A corner grip: the size follows the pointer's distance from the box's
   * pivot (pulling any corner away grows it, toward shrinks it), one update
   * per frame.
   */
  const startResize = (what: Movable, event: React.PointerEvent<HTMLElement>) => {
    const placed = what === "caption" ? placement.current?.caption : placement.current?.hook;
    const box = placed?.box;
    const canvas = canvasRef.current;
    if (!placed || !box || !canvas || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);
    // Measured from the point that stays put (the center, or a Top hook's top edge), so the grip stays under the pointer.
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + ((box.x + box.width * placed.pivot.x) / canvas.width) * rect.width;
    const cy = rect.top + ((box.y + box.height * placed.pivot.y) / canvas.height) * rect.height;
    const reach = Math.max(12, Math.hypot(event.clientX - cx, event.clientY - cy));
    const from = sizeOf(settings, what);
    draggingRef.current = what;
    setResizing(what);
    let pending: number | null = null;
    let frame = 0;
    const flush = () => {
      frame = 0;
      if (pending !== null) onChange(resizeTo(what, pending));
      pending = null;
    };
    const move = (e: PointerEvent) => {
      pending = (from * Math.hypot(e.clientX - cx, e.clientY - cy)) / reach;
      frame ||= requestAnimationFrame(flush);
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      cancelAnimationFrame(frame);
      flush();
      draggingRef.current = null;
      setResizing(null);
      paint();
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  };

  const startDrag = (what: Movable, event: React.PointerEvent<HTMLDivElement>) => {
    const box = what === "caption" ? placement.current?.caption.box : placement.current?.hook?.box;
    const canvas = canvasRef.current;
    if (!box || !canvas || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    handle.focus({ preventScroll: true });
    const rect = canvas.getBoundingClientRect();
    // From where it's drawn (an anchor near an edge draws pushed inside), so it doesn't jump.
    const fromX = (box.x + box.width / 2) / canvas.width;
    const fromY = (box.y + box.height / 2) / canvas.height;
    const { clientX, clientY } = event;
    let moved = false;
    const move = (e: PointerEvent) => {
      const dx = e.clientX - clientX;
      const dy = e.clientY - clientY;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      if (!moved) {
        moved = true;
        draggingRef.current = what;
        setDragging(what);
      }
      const next = moveTo(what, fromX + dx / rect.width, fromY + dy / rect.height, true);
      setSnap({ x: next.snapX, y: next.snapY });
      onChange(next.patch);
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      draggingRef.current = null;
      setDragging(null);
      setSnap({ x: false, y: false });
      paint();
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };

  /**
   * Dragging the picture slides the Fill crop sideways, under the pointer:
   * a shift of the AI's framing (snapping back onto it), or manual's position.
   */
  const startPan = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const crop = placement.current?.crop;
    const canvas = event.currentTarget;
    if (!crop || event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const y = (event.clientY - rect.top) / rect.height;
    if (y < crop.top || y > crop.top + crop.height) return;
    canvas.setPointerCapture(event.pointerId);
    const auto = settings.reframe === "auto";
    // The crop's share of the source width, and where it sits now.
    const share = crop.sw / crop.srcW;
    const center = (crop.sx + crop.sw / 2) / crop.srcW;
    const from = auto ? center - crop.base : crop.sx / (crop.srcW - crop.sw);
    const { clientX } = event;
    let moved = false;
    const move = (e: PointerEvent) => {
      const dx = e.clientX - clientX;
      if (!moved && Math.abs(dx) < 4) return;
      if (!moved) {
        moved = true;
        panningRef.current = true;
        setPanning(true);
      }
      // Source width the pointer has dragged across; the crop moves the other way.
      const shift = (-dx / rect.width) * share;
      if (auto) {
        const pan = Math.min(1 - share / 2 - crop.base, Math.max(share / 2 - crop.base, from + shift));
        onChange({ panX: Math.abs(pan) < PAN_SNAP ? 0 : pan });
      } else {
        const focusX = Math.min(1, Math.max(0, from + shift / (1 - share)));
        onChange({ focusX: Math.abs(focusX - 0.5) < PAN_SNAP / (1 - share) ? 0.5 : focusX });
      }
    };
    const up = () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      if (!moved) return;
      panEnded.current = performance.now();
      panningRef.current = false;
      setPanning(false);
      paint();
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
  };
  /**
   * Dragging one of the AI's panels moves what it shows, under the pointer,
   * in any direction: the correction (see PanelAdjust) rides on the AI's crop,
   * stays on the source, and snaps back onto the AI's framing close by.
   */
  const startPanelMove = (event: React.PointerEvent<HTMLCanvasElement>, panel: PanelPlacement) => {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    canvas.setPointerCapture(event.pointerId);
    const { shown, drawn, srcW, srcH, base, adjust: from, layout, index } = panel;
    const framing = settings.framing;
    // The crop's share of the source, and how far its center may go while it stays on it.
    const shareX = shown.sw / srcW;
    const shareY = shown.sh / srcH;
    const keep = (value: number, share: number, center: number) => {
      const low = share / 2 - center;
      const high = 1 - share / 2 - center;
      const kept = low > high ? value : Math.min(high, Math.max(low, value));
      return Math.abs(kept) < PAN_SNAP ? 0 : kept;
    };
    const { clientX, clientY } = event;
    let moved = false;
    const move = (e: PointerEvent) => {
      const dx = e.clientX - clientX;
      const dy = e.clientY - clientY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        movingPanelRef.current = index;
        setMovingPanel(panel);
      }
      // The pointer's travel across the drawn picture, in source, the other way.
      const x = keep(from.x - (dx / box.width / drawn.w) * shareX, shareX, base.cx);
      const y = keep(from.y - (dy / box.height / drawn.h) * shareY, shareY, base.cy);
      onChange({ framing: withPanelAdjust(framing, layout, index, { ...from, x, y }) });
    };
    const up = () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      if (!moved) return;
      panEnded.current = performance.now();
      movingPanelRef.current = null;
      setMovingPanel(null);
      paint();
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
  };

  /** A press on the picture: an AI panel moves on its own; else the Fill crop slides (startPan). */
  const startReframe = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const list = placement.current?.panels;
    if (!list?.length) {
      startPan(event);
      return;
    }
    const panel = event.button === 0 ? panelAt(list, event.currentTarget, event.clientX, event.clientY) : null;
    if (panel) startPanelMove(event, panel);
  };

  const hoverPanel = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType !== "mouse" || movingPanelRef.current !== null) return;
    const list = placement.current?.panels ?? [];
    const index = list.length ? (panelAt(list, event.currentTarget, event.clientX, event.clientY)?.index ?? null) : null;
    setHoveredPanel((current) => (current === index ? current : index));
  };

  // Zooming a panel: a pinch on a trackpad (a wheel with Ctrl), or the wheel
  // with Ctrl or ⌘ held. A plain wheel still scrolls the page. Native, since
  // React's wheel listener is passive and couldn't stop the page zooming.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      const list = placement.current?.panels;
      const panel = list?.length ? panelAt(list, canvas, event.clientX, event.clientY) : null;
      if (!panel) return;
      event.preventDefault();
      const key = `${panel.layout}:${panel.index}`;
      const last = zoomedRef.current;
      const current = last?.key === key && event.timeStamp - last.at < 400 ? last.zoom : panel.adjust.zoom;
      const step = Math.max(-40, Math.min(40, event.deltaY));
      const zoom = zoomWithin(panel, current * Math.exp(-step * 0.01));
      zoomedRef.current = { key, zoom, at: event.timeStamp };
      const { settings: s, onChange: change } = latest.current;
      change({
        framing: withPanelAdjust(s.framing, panel.layout, panel.index, {
          ...panelAdjust(s, panel.layout, panel.index),
          zoom,
        }),
      });
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [ready]);

  /** The live layout's panels the user has corrected. */
  const corrected =
    liveLayout !== null && liveLayout !== "fit" && (settings.framing?.[liveLayout] ?? []).some(isAdjusted);

  /** Moved off where the AI (or, in manual, the middle) framed it. */
  const panned =
    settings.aspect !== "16:9" && (settings.reframe === "auto" ? (settings.panX ?? 0) !== 0 : settings.focusX !== 0.5);
  const resetPan = () =>
    onChange(
      settings.reframe === "auto"
        ? {
            panX: 0,
            // The panels of the layout on screen, back to the AI's framing.
            ...(liveLayout ? { framing: { ...settings.framing, [liveLayout]: [] } } : {}),
          }
        : { focusX: 0.5 }
    );

  const moving = dragging ?? resizing ?? placing;
  const showZones = settings.aspect === "9:16" && moving !== null;
  const hasHook = settings.hookTitle && Boolean(settings.hookText.trim());
  /** Each handle: always outlined while placed, on stage hover when it's the tab's, else on its own hover. */
  const handleVisibility = (what: Movable) =>
    placing === what || (touch && focus === what && !playing) ? "shown" : focus === what ? "stage" : "self";
  const clamped = Math.min(end, Math.max(start, time));
  const areaRef = useRef<HTMLDivElement>(null);
  const box = useFitBox(areaRef, size.width / size.height);
  // A small preview (a phone with the settings sheet up) gets a shorter status card.
  const narrow = box !== null && box.width < 240;
  // What the loader is waiting on: the cut (how far its read is, when
  // there's a measure), then the face tracking (queued, then running).
  const reached = Math.min(source?.reached ?? 0, source?.from ?? 0);
  const loaderState: StageLoaderState =
    source?.status === "error"
      ? { phase: "error", real: null, label: "", idle: true }
      : !ready
        ? {
            phase: "cut",
            real: source && source.from > 20 ? reached / source.from : null,
            label: "Preparing your clip",
          }
        : {
            phase: "track",
            real: track?.status === "running" ? track.progress : null,
            label: narrow ? "Finding faces" : "Finding the faces to follow",
          };
  // The stretch of source the timeline shows: the fetched cut, or the clip itself until it arrives.
  const from = Math.min(source?.from ?? start, start);
  const to = Math.max(source?.to ?? end, end);

  const seek = (value: number) => {
    const t = Math.min(end, Math.max(start, value));
    setTime(t);
    if (videoRef.current) videoRef.current.currentTime = Math.max(0, t - offset);
  };
  const trim = (edge: "start" | "end", value: number) => {
    if (edge === "start")
      onChange({
        start: Math.min(end - MIN_CLIP_SECONDS, Math.max(from, value)),
      });
    else
      onChange({
        end: Math.max(start + MIN_CLIP_SECONDS, Math.min(to, value)),
      });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={cn("relative min-h-0 flex-1 overflow-hidden", STAGE_BACKDROP)}>
        <div ref={areaRef} className="absolute inset-0 flex items-center justify-center p-3 md:p-8">
          <div className="relative" style={box ? { width: box.width, height: box.height } : { visibility: "hidden" }}>
            {/* the whole source behind the stage while the picture is dragged, so you see what's off-frame */}
            {panCrop && box && (
              <canvas
                ref={ghostRef}
                aria-hidden
                width={640}
                height={Math.round((640 * panCrop.srcH) / panCrop.srcW)}
                className={cn(
                  "pointer-events-none absolute rounded-[14px] ring-1 ring-white/10 transition-opacity duration-200",
                  panning ? "opacity-35" : "opacity-0"
                )}
                style={ghostRect(panCrop, box)}
              />
            )}
            <div
              className="group/stage relative h-full w-full overflow-hidden rounded-[20px] bg-black shadow-[0_0_0_1px_rgba(16,24,40,0.08),0_24px_60px_-24px_rgba(16,24,40,0.5)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_24px_60px_-24px_rgba(0,0,0,0.8)]"
              onPointerEnter={() => {
                hovering.current = true;
                paint();
              }}
              onPointerLeave={() => {
                hovering.current = false;
                paint();
              }}
            >
              {ready ? (
                <>
                  <video
                    ref={videoRef}
                    src={source!.url}
                    playsInline
                    preload="auto"
                    onLoadedData={(event) => {
                      event.currentTarget.currentTime = Math.max(0, start - offset);
                    }}
                    onSeeked={paint}
                    onPause={() => setPlaying(false)}
                    className="pointer-events-none absolute h-px w-px opacity-0"
                  />
                  {background && settings.bottomVideo && (
                    <video
                      ref={backgroundRef}
                      src={background}
                      muted
                      loop
                      playsInline
                      preload="auto"
                      onLoadedData={paint}
                      className="pointer-events-none absolute h-px w-px opacity-0"
                    />
                  )}
                  <canvas
                    ref={canvasRef}
                    width={size.width}
                    height={size.height}
                    onPointerDown={startReframe}
                    onPointerMove={hoverPanel}
                    onPointerLeave={() => setHoveredPanel(null)}
                    onClick={() => {
                      if (performance.now() - panEnded.current > 250) toggle();
                    }}
                    className={cn(
                      "absolute inset-0 h-full w-full",
                      panning || movingPanel
                        ? "cursor-grabbing"
                        : canPan || panels.length
                          ? "cursor-grab touch-none"
                          : "cursor-pointer"
                    )}
                  />
                  {/* the AI's panels: the one under the pointer (every one, paused on a touch screen), and the one moved */}
                  {panels.map((panel) => {
                    const active = movingPanel?.index === panel.index;
                    const shown =
                      active ||
                      (!movingPanel && !panning && !moving && (hoveredPanel === panel.index || (touch && !playing)));
                    const name = panel.layout === "fit" ? "" : PANEL_NAMES[panel.layout][panel.index];
                    const single = panels.length === 1;
                    const adjust = panelAdjust(settings, panel.layout, panel.index);
                    const zoomBy = (factor: number) =>
                      onChange({
                        framing: withPanelAdjust(settings.framing, panel.layout, panel.index, {
                          ...adjust,
                          zoom: zoomWithin(panel, adjust.zoom * factor),
                        }),
                      });
                    // Each way it zooms only while that changes the picture (see zoomWithin).
                    const canOut = zoomWithin(panel, adjust.zoom / PANEL_ZOOM_STEP) < adjust.zoom - 0.001;
                    const canIn = zoomWithin(panel, adjust.zoom * PANEL_ZOOM_STEP) > adjust.zoom + 0.001;
                    const what = single ? "the frame" : (name || "panel").toLowerCase();
                    return (
                      <div
                        key={`${panel.layout}${panel.index}`}
                        className={cn(
                          "pointer-events-none absolute transition-opacity duration-150",
                          single && "rounded-[20px]",
                          shown ? "opacity-100" : "opacity-0"
                        )}
                        style={{
                          left: `${panel.rect.x * 100}%`,
                          top: `${panel.rect.y * 100}%`,
                          width: `${panel.rect.w * 100}%`,
                          height: `${panel.rect.h * 100}%`,
                        }}
                      >
                        {active &&
                          [1 / 3, 2 / 3].map((at) => (
                            <span key={at}>
                              <span className="absolute inset-y-0 w-px bg-white/30" style={{ left: `${at * 100}%` }} />
                              <span className="absolute inset-x-0 h-px bg-white/30" style={{ top: `${at * 100}%` }} />
                            </span>
                          ))}
                        <span
                          className={cn(
                            "absolute inset-0 rounded-[inherit] ring-inset",
                            active ? "ring-2 ring-primary" : "ring-[1.5px] ring-white/75"
                          )}
                        />
                        {!active && !single && (
                          <span
                            aria-hidden
                            className="absolute left-2 top-2 inline-flex h-6 items-center gap-1 rounded-full bg-black/60 px-2 text-[10.5px] font-medium text-white backdrop-blur-md"
                          >
                            <Move className="h-3 w-3" />
                            {!narrow && name}
                          </span>
                        )}
                        {/* its zoom, right on it: out when the AI framed it too tight, in when too wide */}
                        {!active && (
                          <div
                            role="group"
                            aria-label={`Zoom ${what}`}
                            onPointerEnter={() => setHoveredPanel(panel.index)}
                            onPointerLeave={() => setHoveredPanel(null)}
                            onClick={(event) => event.stopPropagation()}
                            className={cn(
                              "absolute right-2 top-2 inline-flex h-7 items-center rounded-full bg-black/60 p-0.5 text-white ring-1 ring-white/10 backdrop-blur-md",
                              shown && "pointer-events-auto"
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => zoomBy(1 / PANEL_ZOOM_STEP)}
                              disabled={!canOut}
                              tabIndex={shown ? 0 : -1}
                              aria-label={`Zoom out ${what}`}
                              title="Zoom out (show more)"
                              className="flex h-6 w-6 items-center justify-center rounded-full outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-35 disabled:hover:bg-transparent"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            {!narrow && (
                              <span className="w-9 text-center font-mono text-[10.5px] tabular-nums">
                                {Math.round(adjust.zoom * 100)}%
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => zoomBy(PANEL_ZOOM_STEP)}
                              disabled={!canIn}
                              tabIndex={shown ? 0 : -1}
                              aria-label={`Zoom in ${what}`}
                              title="Zoom in (show less)"
                              className="flex h-6 w-6 items-center justify-center rounded-full outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-35 disabled:hover:bg-transparent"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            {isAdjusted(adjust) && (
                              <button
                                type="button"
                                onClick={() =>
                                  onChange({
                                    framing: withPanelAdjust(settings.framing, panel.layout, panel.index, NO_ADJUST),
                                  })
                                }
                                tabIndex={shown ? 0 : -1}
                                aria-label={`Put ${what} back to the AI's framing`}
                                title="Back to the AI's framing"
                                className="flex h-6 w-6 items-center justify-center rounded-full outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60"
                              >
                                <RotateCcw className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {/* while dragged: the crop's outline and thirds */}
                  {panCrop && (
                    <div
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute inset-x-0 transition-opacity duration-200",
                        panCrop.height === 1 && "rounded-[20px]",
                        panning ? "opacity-100" : "opacity-0"
                      )}
                      style={{ top: `${panCrop.top * 100}%`, height: `${panCrop.height * 100}%` }}
                    >
                      {[1 / 3, 2 / 3].map((at) => (
                        <span key={`x${at}`}>
                          <span className="absolute inset-y-0 w-px bg-white/30" style={{ left: `${at * 100}%` }} />
                          <span className="absolute inset-x-0 h-px bg-white/30" style={{ top: `${at * 100}%` }} />
                        </span>
                      ))}
                      <span className="absolute inset-0 rounded-[inherit] ring-2 ring-inset ring-primary" />
                    </div>
                  )}
                  {/* where the apps' own buttons and text will sit, while placing captions or the hook */}
                  <div
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-0 transition-opacity duration-200",
                      showZones ? "opacity-100" : "opacity-0"
                    )}
                  >
                    {APP_UI_ZONES.map((zone, i) => (
                      <span
                        key={i}
                        className={cn("absolute", SAFE_ZONE_FILL)}
                        style={{
                          left: `${zone.x * 100}%`,
                          top: `${zone.y * 100}%`,
                          width: `${zone.w * 100}%`,
                          height: `${zone.h * 100}%`,
                        }}
                      />
                    ))}
                    {!(moving === "caption" ? captionCovered : moving === "hook" && hookCovered) && (
                      <span className="absolute inset-x-0 bottom-[7%] text-center text-[11px] font-medium text-white/70">
                        App buttons
                      </span>
                    )}
                  </div>
                  {/* center lines, while what's dragged is snapped to them */}
                  {dragging && snap.x && (
                    <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-primary shadow-[0_0_0_0.5px_rgba(0,0,0,0.35)]" />
                  )}
                  {dragging && snap.y && (
                    <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-primary shadow-[0_0_0_0.5px_rgba(0,0,0,0.35)]" />
                  )}
                  {settings.captions !== "off" && (
                    <MoveHandle
                      ref={captionHandle}
                      label="Captions"
                      visibility={handleVisibility("caption")}
                      active={dragging === "caption" ? "move" : resizing === "caption" ? "resize" : null}
                      covered={captionCovered}
                      readout={
                        resizing === "caption"
                          ? `${Math.round(settings.captionSize * 100)}%`
                          : `X ${Math.round(settings.captionX * 100)} · Y ${Math.round(settings.captionY * 100)}`
                      }
                      onPointerDown={(event) => startDrag("caption", event)}
                      onResize={(event) => startResize("caption", event)}
                      onResetSize={() => onChange(resizeTo("caption", 1))}
                      onKeyDown={(event) => onHandleKey("caption", event)}
                    />
                  )}
                  {hasHook && (
                    <MoveHandle
                      ref={hookHandle}
                      label="Hook"
                      visibility={handleVisibility("hook")}
                      active={dragging === "hook" ? "move" : resizing === "hook" ? "resize" : null}
                      covered={hookCovered}
                      readout={
                        resizing === "hook"
                          ? `${Math.round(settings.hookSize * 100)}%`
                          : `X ${Math.round(settings.hookX * 100)} · Y ${Math.round(settings.hookY * 100)}`
                      }
                      onPointerDown={(event) => startDrag("hook", event)}
                      onResize={(event) => startResize("hook", event)}
                      onResetSize={() => onChange(resizeTo("hook", 1))}
                      onKeyDown={(event) => onHandleKey("hook", event)}
                    />
                  )}
                  {!playing && !moving && !panning && (
                    <button
                      type="button"
                      onClick={toggle}
                      aria-label="Play preview"
                      className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/20 backdrop-blur-md transition-colors hover:bg-black/60"
                    >
                      <Play className="ml-0.5 h-6 w-6 fill-white" />
                    </button>
                  )}
                  {panning && panCrop && <PanNavigator crop={panCrop} auto={settings.reframe === "auto"} panned={panned} />}
                  {movingPanel && <PanelNavigator panel={movingPanel} adjust={panelAdjust(settings, movingPanel.layout, movingPanel.index)} />}
                  {(canPan || panels.length > 0) && !panned && !corrected && !playing && !moving && !panning && (
                    <span
                      className={cn(
                        "pointer-events-none absolute bottom-3 left-3 inline-flex h-7 items-center gap-1.5 rounded-full bg-black/55 px-2.5 text-[11px] font-medium text-white backdrop-blur-md transition-opacity duration-150",
                        touch ? "opacity-100" : "opacity-0 group-hover/stage:opacity-100"
                      )}
                    >
                      {panels.length > 0 ? <Move className="h-3.5 w-3.5" /> : <MoveHorizontal className="h-3.5 w-3.5" />}{" "}
                      {narrow
                        ? "Drag"
                        : panels.length > 1
                          ? "Drag a panel to move it, − + to zoom"
                          : panels.length
                            ? "Drag to move, − + to zoom"
                            : "Drag to reframe"}
                    </span>
                  )}
                  <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5">
                    {(panned || corrected) && !panning && !movingPanel && (
                      <button
                        type="button"
                        onClick={resetPan}
                        aria-label="Reset framing"
                        title={settings.reframe === "auto" ? "Back to the AI's framing" : "Back to the middle"}
                        className="pointer-events-auto inline-flex h-7 items-center gap-1.5 rounded-full bg-black/55 px-2.5 text-[11px] font-medium text-white ring-1 ring-white/10 backdrop-blur-md transition-colors hover:bg-black/75"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {!narrow && "Reset framing"}
                      </button>
                    )}
                    {reframing && track?.status === "ready" && (
                      <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/55 px-2.5 text-[11px] font-medium text-white backdrop-blur-md">
                        <ScanFace className="h-3.5 w-3.5" />
                        {`AI · ${LAYOUTS.find((l) => l.id === (liveLayout ?? "fill"))?.label}`}
                      </span>
                    )}
                  </div>
                </>
              ) : null}
              {/* until the cut is in and (for the AI layouts) its faces are tracked: the loader, then the picture fades in framed */}
              <StageLoader
                key={clip.id}
                shown={!ready || tracking}
                box={box}
                thumbnailUrl={thumbnailUrl}
                tracks={reframing}
                trackSeconds={Math.max(3, (end - start) * TRACK_SECONDS_PER_SECOND)}
                {...loaderState}
              >
                {source?.status === "error" && (
                  <>
                    <p className="text-[13px] leading-relaxed">{source.error}</p>
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium text-[#0B0D12]"
                    >
                      <RotateCw className="h-3.5 w-3.5" /> Try again
                    </button>
                  </>
                )}
              </StageLoader>
            </div>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "flex items-center gap-3 border-t border-hairline px-3 py-3 sm:gap-4 sm:px-4",
          compact && "max-md:hidden"
        )}
      >
        <button
          type="button"
          onClick={toggle}
          disabled={!playable}
          aria-label={playing ? "Pause" : "Play"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-heading text-surface outline-none transition-[transform,opacity] active:scale-95 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-40 dark:bg-white dark:text-[#0B0D12]"
        >
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
        </button>
        <span className="shrink-0 whitespace-nowrap font-mono text-[12px] tabular-nums text-heading">
          {formatClock(outputTimeAt(ranges, clamped))}
          <span className="text-subtle"> / {formatClock(outputLength)}</span>
        </span>
        <Timeline
          from={from}
          to={to}
          start={start}
          end={end}
          time={clamped}
          words={words}
          waveform={waveform}
          kept={removePauses ? ranges : null}
          disabled={!playable}
          onSeek={seek}
          onTrim={trim}
        />
      </div>
    </div>
  );
}

/** What the stage loader is waiting on (see StageLoader). */
interface StageLoaderState {
  phase: "cut" | "track" | "error";
  /** The step's real progress (0-1), or null while it has none to give. */
  real: number | null;
  label: string;
  /** Nothing running (an error): no beam, no progress. */
  idle?: boolean;
}

// The stage's corner radius (rounded-[20px]) and the loader's stroke width.
const STAGE_RADIUS = 20;
const LOADER_STROKE = 3;
// One lap of the beam round the frame.
const BEAM_LAP = "2.6s";
// How long the steps usually take, for the loader's pace: a cut, and face
// tracking per second of clip.
const CUT_SECONDS = 60;
const TRACK_SECONDS_PER_SECOND = 0.15;
// Where the cut ends on the stroke when face tracking follows it.
const CUT_SHARE = 0.7;
// The most a step shows before it's really done.
const STEP_CAP = 0.97;
// Short of that, it always creeps on (this share of the way left, per
// second), so it never sits still while a step runs long.
const CREEP = 0.06;

/**
 * The loader's progress, paced to feel quick: it races ahead at first and
 * slows the longer it runs. Per step it shows whichever is ahead of the real
 * progress (eased the same way) and a guess (a third in the first couple of
 * seconds, then the rest at the step's usual pace), never goes back, never
 * stops while the step runs, and only fills up when it's done. The cut fills
 * the first CUT_SHARE of the stroke and tracking the rest (all of it, when
 * the cut was already in), so it's one run, never starting over.
 */
function usePacedProgress(
  shown: boolean,
  phase: StageLoaderState["phase"],
  real: number | null,
  tracks: boolean,
  trackSeconds: number
): number {
  const [progress, setProgress] = useState(0);
  const live = useRef({ phase, real, tracks, trackSeconds });
  useEffect(() => {
    live.current = { phase, real, tracks, trackSeconds };
  }, [phase, real, tracks, trackSeconds]);

  useEffect(() => {
    if (!shown) return;
    const began = new Map<string, number>();
    let sawCut = false;
    let value = 0;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const step = live.current;
      if (!began.has(step.phase)) began.set(step.phase, now);
      if (step.phase === "cut") sawCut = true;
      const seconds = (now - began.get(step.phase)!) / 1000;
      const usual = step.phase === "cut" ? CUT_SECONDS : step.trackSeconds;
      const guess = 0.35 * (1 - Math.exp(-seconds / 1.2)) + 0.57 * (1 - Math.exp((-2.3 * seconds) / usual));
      // Eased so it's quick early and only reaches the cap as the step ends.
      const measured = step.real === null ? 0 : STEP_CAP * (1 - (1 - Math.min(1, step.real)) ** 2);
      const finished = step.real !== null && step.real >= 1;
      const [from, to] =
        step.phase === "cut" ? [0, step.tracks ? CUT_SHARE : 1] : [sawCut ? CUT_SHARE : 0, 1];
      const ceiling = finished ? to : from + (to - from) * STEP_CAP;
      const target = Math.min(ceiling, from + (to - from) * (finished ? 1 : Math.max(guess, measured)));
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (step.phase !== "error") {
        const chase = (target - value) * Math.min(1, dt * 5);
        const creep = (ceiling - value) * CREEP * dt;
        value = Math.min(Math.max(value, ceiling), value + Math.max(chase, creep, 0));
      }
      setProgress(value);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [shown]);

  // Done: full, as the picture fades in.
  return shown ? progress : 1;
}

/**
 * The stage while its clip loads (the cut, then face tracking): the video's
 * thumbnail, dimmed and soft, with the progress as a stroke drawn round the
 * frame from the top middle, and a beam lapping it so it always reads as
 * working. It fades out onto the picture, already framed. No beam for
 * reduced motion.
 */
function StageLoader({
  shown,
  box,
  thumbnailUrl,
  tracks,
  trackSeconds,
  phase,
  real,
  label,
  idle,
  children,
}: StageLoaderState & {
  shown: boolean;
  box: { width: number; height: number } | null;
  thumbnailUrl: string | null;
  /** Face tracking follows the cut. */
  tracks: boolean;
  /** How long tracking this clip usually takes. */
  trackSeconds: number;
  /** In place of the readout (an error and its retry). */
  children?: ReactNode;
}) {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const done = usePacedProgress(shown, phase, real, tracks, trackSeconds);
  const inset = LOADER_STROKE / 2;
  const w = Math.max(0, (box?.width ?? 0) - LOADER_STROKE);
  const h = Math.max(0, (box?.height ?? 0) - LOADER_STROKE);
  const r = STAGE_RADIUS - inset;
  const length = 2 * (w + h) - (8 - 2 * Math.PI) * r;
  // A rect's stroke starts just past its top-left corner: this moves it to the top middle.
  const top = w / 2 - r;
  const tail = length * 0.2;
  const head = length * 0.05;
  const small = box !== null && box.width < 240;
  const frame = { x: inset, y: inset, width: w, height: h, rx: r, ry: r, fill: "none", strokeWidth: LOADER_STROKE };
  const lap = (from: number) => (
    <animate attributeName="stroke-dashoffset" from={-from} to={-from - length} dur={BEAM_LAP} repeatCount="indefinite" />
  );
  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!shown}
      className={cn(
        "absolute inset-0 z-30 overflow-hidden rounded-[inherit] bg-black transition-opacity duration-500",
        shown ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      {thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail
        <img
          src={thumbnailUrl}
          alt=""
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-[10px]"
        />
      )}
      <div className="absolute inset-0 bg-black/35" />
      {box && length > 0 && (
        <svg aria-hidden className="pointer-events-none absolute inset-0" width={box.width} height={box.height}>
          <rect {...frame} stroke="rgba(255,255,255,0.12)" />
          {!idle && done > 0.003 && (
            <rect
              {...frame}
              stroke="var(--color-primary)"
              strokeLinecap="round"
              strokeDasharray={`${done * length} ${length}`}
              strokeDashoffset={-top}
            />
          )}
          {shown && !idle && !still && (
            <>
              <rect {...frame} stroke="rgba(255,255,255,0.2)" strokeDasharray={`${tail} ${length - tail}`}>
                {lap(top)}
              </rect>
              <rect
                {...frame}
                stroke="rgba(255,255,255,0.9)"
                strokeLinecap="round"
                strokeDasharray={`${head} ${length - head}`}
              >
                {lap(top + tail - head)}
              </rect>
            </>
          )}
        </svg>
      )}
      <div className="absolute left-1/2 top-1/2 w-[min(280px,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 text-center text-white">
        {children ? (
          <div className="rounded-2xl bg-black/60 p-4 backdrop-blur-xl">{children}</div>
        ) : (
          <>
            <p
              className={cn(
                "font-mono font-semibold leading-none tracking-tight tabular-nums",
                small ? "text-[22px]" : "text-[30px]"
              )}
            >
              {Math.floor(done * 100)}%
            </p>
            <p className="mt-2.5 text-[13px] font-medium text-white/85">{label}</p>
          </>
        )}
      </div>
    </div>
  );
}

type Box = { x: number; y: number; width: number; height: number };

/** Puts a drag handle over a box (fractions of the frame), or hides it. */
function placeHandle(handle: HTMLDivElement | null, box: Box | null) {
  if (!handle) return;
  handle.style.display = box ? "" : "none";
  if (!box) return;
  handle.style.left = `${box.x * 100}%`;
  handle.style.top = `${box.y * 100}%`;
  handle.style.width = `${box.width * 100}%`;
  handle.style.height = `${box.height * 100}%`;
  // Near the top, its label goes underneath.
  handle.dataset.flip = box.y < 0.1 ? "true" : "false";
}

/** The corner grips: where each sits, and the resize cursor that points along its diagonal. */
const GRIPS = [
  { at: "-left-[5px] -top-[5px]", cursor: "cursor-nwse-resize" },
  { at: "-right-[5px] -top-[5px]", cursor: "cursor-nesw-resize" },
  { at: "-bottom-[5px] -left-[5px]", cursor: "cursor-nesw-resize" },
  { at: "-bottom-[5px] -right-[5px]", cursor: "cursor-nwse-resize" },
];

/**
 * A handle over the captions or the hook on the preview (which places it
 * every frame): drag it to move, drag a corner grip to resize (double-click
 * one for 100%). A dashed outline, a label on hover, the spot or size while
 * held; amber when it sits under the apps' own buttons.
 */
function MoveHandle({
  ref,
  label,
  visibility,
  active,
  covered,
  readout,
  onPointerDown,
  onResize,
  onResetSize,
  onKeyDown,
}: {
  ref: React.Ref<HTMLDivElement>;
  label: string;
  /** Outlined always (its pad is in use), while the stage is hovered, or only while it is. */
  visibility: "shown" | "stage" | "self";
  /** Being moved or resized right now. */
  active: "move" | "resize" | null;
  covered: boolean;
  readout: string;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onResize: (event: React.PointerEvent<HTMLElement>) => void;
  onResetSize: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}) {
  const held = active !== null;
  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-roledescription="movable"
      aria-label={`${label}. Drag to move, or drag a corner to resize. Arrow keys move it, plus and minus resize it.`}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={cn(
        "group/handle absolute touch-none rounded-[14px] border outline-none transition-[opacity,border-color,background-color] duration-150 focus-visible:opacity-100",
        held
          ? cn("border-primary bg-primary/[0.08] opacity-100", active === "move" && "cursor-grabbing")
          : cn(
              "cursor-grab border-dashed shadow-[0_0_0_1px_rgba(0,0,0,0.18)] hover:border-solid hover:bg-white/[0.06] hover:opacity-100",
              covered ? "border-amber-300" : "border-white/80",
              visibility === "shown"
                ? "opacity-100"
                : visibility === "stage"
                  ? "opacity-0 group-hover/stage:opacity-100"
                  : "opacity-0"
            )
      )}
    >
      {GRIPS.map((grip) => (
        <span
          key={grip.at}
          aria-hidden
          onPointerDown={onResize}
          onDoubleClick={(event) => {
            event.stopPropagation();
            onResetSize();
          }}
          className={cn(
            // a 9px square with a 25px reach
            "absolute h-[9px] w-[9px] rounded-[2.5px] transition-[transform,background-color] duration-150 before:absolute before:-inset-2 before:content-[''] hover:scale-[1.35] [@media(pointer:coarse)]:before:-inset-4",
            grip.at,
            grip.cursor,
            // cn() doesn't merge classes, so the held and resting looks are kept apart
            held
              ? "bg-primary shadow-[0_0_0_1.5px_#fff]"
              : "bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.3),0_1px_3px_rgba(0,0,0,0.3)] hover:bg-primary hover:shadow-[0_0_0_1.5px_#fff]",
            active === "resize" && "scale-[1.35]"
          )}
        />
      ))}
      <span
        className={cn(
          "pointer-events-none absolute bottom-full left-1/2 mb-2.5 inline-flex h-6 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-black/65 px-2.5 text-[11px] font-medium text-white shadow-[0_4px_14px_rgba(0,0,0,0.25)] ring-1 ring-white/10 backdrop-blur-md transition-opacity group-data-[flip=true]/handle:bottom-auto group-data-[flip=true]/handle:top-full group-data-[flip=true]/handle:mb-0 group-data-[flip=true]/handle:mt-2.5",
          held || (visibility === "shown" && covered)
            ? "opacity-100"
            : "opacity-0 group-hover/handle:opacity-100 group-focus-visible/handle:opacity-100"
        )}
      >
        {held ? (
          <>
            {active === "resize" && <Scaling className="h-3 w-3" />}
            <span className="font-mono tabular-nums">{readout}</span>
          </>
        ) : (
          <>
            <Move className="h-3 w-3" /> Move {label.toLowerCase()}
          </>
        )}
        {covered && (
          <span className="inline-flex items-center gap-1 text-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> Under app buttons
          </span>
        )}
      </span>
    </div>
  );
}

/** Where the whole source sits around the stage, lined up with the crop the stage shows. */
function ghostRect(crop: FrameCrop, box: { width: number; height: number }): CSSProperties {
  const scale = box.width / crop.sw;
  return {
    left: -crop.sx * scale,
    top: crop.top * box.height - crop.sy * scale,
    width: crop.srcW * scale,
    height: crop.srcH * scale,
  };
}

/**
 * While the picture is dragged: a map of the source with the crop's window
 * and the AI's spot (the middle, in manual), and where the window sits.
 */
/**
 * While one of the AI's panels is moved: the whole source with the panel's
 * crop on it and the AI's own center as a dot, its name, and its zoom.
 */
function PanelNavigator({ panel, adjust }: { panel: PanelPlacement; adjust: PanelAdjust }) {
  const { shown, srcW, srcH, base } = panel;
  const mapWidth = 44;
  const mapHeight = Math.round(Math.min(26, (mapWidth * srcH) / srcW));
  const pct = (part: number, whole: number) => `${(part / whole) * 100}%`;
  const name = panel.layout === "fit" ? "" : PANEL_NAMES[panel.layout][panel.index];
  return (
    <div className="pointer-events-none absolute left-1/2 top-3 inline-flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-[12px] bg-black/65 py-1.5 pl-1.5 pr-3 text-[11px] font-medium text-white shadow-[0_4px_14px_rgba(0,0,0,0.25)] ring-1 ring-white/10 backdrop-blur-md">
      <span className="relative overflow-hidden rounded-[6px] bg-white/15" style={{ width: mapWidth, height: mapHeight }}>
        <span
          className="absolute rounded-[3px] border-[1.5px] border-white bg-white/25"
          style={{
            left: pct(shown.sx, srcW),
            width: pct(shown.sw, srcW),
            top: pct(shown.sy, srcH),
            height: pct(shown.sh, srcH),
          }}
        />
        <span
          className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary"
          style={{ left: `${base.cx * 100}%`, top: `${base.cy * 100}%` }}
        />
      </span>
      {name && name !== "Frame" && <span>{name}</span>}
      {isAdjusted(adjust) ? (
        <span className="font-mono tabular-nums text-white/75">{Math.round(adjust.zoom * 100)}%</span>
      ) : (
        <span className="inline-flex items-center gap-1 text-white/75">
          <ScanFace className="h-3.5 w-3.5" /> AI framing
        </span>
      )}
    </div>
  );
}

function PanNavigator({ crop, auto, panned }: { crop: FrameCrop; auto: boolean; panned: boolean }) {
  const mapWidth = 44;
  const mapHeight = Math.round(Math.min(26, (mapWidth * crop.srcH) / crop.srcW));
  const pct = (part: number, whole: number) => `${(part / whole) * 100}%`;
  return (
    <div className="pointer-events-none absolute left-1/2 top-3 inline-flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-[12px] bg-black/65 py-1.5 pl-1.5 pr-3 text-[11px] font-medium text-white shadow-[0_4px_14px_rgba(0,0,0,0.25)] ring-1 ring-white/10 backdrop-blur-md">
      <span className="relative overflow-hidden rounded-[6px] bg-white/15" style={{ width: mapWidth, height: mapHeight }}>
        <span
          className="absolute rounded-[3px] border-[1.5px] border-white bg-white/25"
          style={{
            left: pct(crop.sx, crop.srcW),
            width: pct(crop.sw, crop.srcW),
            top: pct(crop.sy, crop.srcH),
            height: pct(crop.sh, crop.srcH),
          }}
        />
        <span className="absolute inset-y-0 w-px -translate-x-1/2 bg-primary" style={{ left: `${crop.base * 100}%` }} />
      </span>
      {panned ? (
        <span className="font-mono tabular-nums">{Math.round((crop.sx / (crop.srcW - crop.sw)) * 100)}%</span>
      ) : auto ? (
        <span className="inline-flex items-center gap-1">
          <ScanFace className="h-3.5 w-3.5" /> AI framing
        </span>
      ) : (
        "Centered"
      )}
    </div>
  );
}

/** The largest box of `ratio` (w/h) that fits inside the element, kept up to date. */
function useFitBox(ref: React.RefObject<HTMLDivElement | null>, ratio: number) {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const w = Math.max(0, Math.min(width, height * ratio));
      setBox({ width: Math.floor(w), height: Math.floor(w / ratio) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, ratio]);
  return box;
}

/** The waveform's bars, in CSS pixels. */
const WAVE_BAR = 2;
const WAVE_STEP = 3.5;
const WAVE_MORPH_MS = 420;

/** A stable 0-1 number for a string, so the stand-in wave looks the same every time. */
function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Each bar's height (0-1) across from..to: the audio's loudness, or, until
 * it's decoded (or where it can't be), a wave shaped by when the words are said.
 */
function waveLevels(
  count: number,
  from: number,
  to: number,
  waveform: Waveform | null,
  words: TranscriptWord[]
): Float32Array {
  const levels = new Float32Array(count);
  const span = to - from;
  let w = 0;
  for (let i = 0; i < count; i++) {
    const t0 = from + (i / count) * span;
    const t1 = from + ((i + 1) / count) * span;
    let level = 0;
    if (waveform) {
      const a = Math.max(0, Math.floor((t0 - waveform.start) * waveform.rate));
      const b = Math.min(waveform.levels.length, Math.ceil((t1 - waveform.start) * waveform.rate));
      let max = 0;
      let sum = 0;
      for (let k = a; k < b; k++) {
        max = Math.max(max, waveform.levels[k]);
        sum += waveform.levels[k];
      }
      level = b > a ? 0.65 * max + (0.35 * sum) / (b - a) : 0;
    } else {
      const mid = (t0 + t1) / 2;
      while (w < words.length && words[w][1] < t0) w++;
      for (let k = w; k < words.length && words[k][0] <= t1; k++) {
        const [a, b, text] = words[k];
        const p = Math.min(1, Math.max(0, (mid - a) / Math.max(0.05, b - a)));
        const bump = Math.sin(Math.PI * p) ** 0.6 * (0.5 + 0.45 * hash01(text));
        level = Math.max(level, bump * (0.78 + 0.22 * hash01(`${k}:${i}`)));
      }
    }
    // A floor so silence still reads as a line; a curve so quiet speech still shows.
    levels[i] = 0.06 + 0.94 * Math.min(1, level) ** 0.75;
  }
  return levels;
}

/** Paints the bars: dim outside the clip, ink inside, the played part in a brand trail. */
function paintWave(
  canvas: HTMLCanvasElement,
  levels: Float32Array,
  view: { from: number; to: number; start: number; end: number; time: number; kept: [number, number][] | null }
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const ink = getComputedStyle(canvas).color;
  const span = Math.max(0.001, view.to - view.from);
  const xOf = (t: number) => ((t - view.from) / span) * width;
  const trail = ctx.createLinearGradient(xOf(view.start), 0, Math.max(xOf(view.start) + 1, xOf(view.time)), 0);
  trail.addColorStop(0, "rgba(51, 92, 255, 0.55)");
  trail.addColorStop(1, "#4F75FF");
  const room = height - 14;
  const mid = height / 2;
  const count = levels.length;
  for (let i = 0; i < count; i++) {
    const x = i * WAVE_STEP + (WAVE_STEP - WAVE_BAR) / 2;
    const t = view.from + ((i + 0.5) / count) * span;
    const inside = t >= view.start && t <= view.end;
    const dropped = inside && view.kept !== null && !view.kept.some(([a, b]) => t >= a && t < b);
    if (inside && !dropped && t <= view.time) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = trail;
    } else {
      ctx.globalAlpha = !inside ? 0.16 : dropped ? 0.22 : 0.6;
      ctx.fillStyle = ink;
    }
    const h = Math.max(2, levels[i] * room);
    ctx.beginPath();
    ctx.roundRect(x, mid - h / 2, WAVE_BAR, h, WAVE_BAR / 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The clip's waveform once its cut's audio is decoded; null until then, or if it can't be. */
function useWaveform(source: ClipSource | undefined): Waveform | null {
  const [loaded, setLoaded] = useState<{ blob: Blob; waveform: Waveform | null } | null>(null);
  useEffect(() => {
    if (!source) return;
    let live = true;
    void loadWaveform(source).then((waveform) => {
      if (live) setLoaded({ blob: source.blob, waveform });
    });
    return () => {
      live = false;
    };
  }, [source]);
  return loaded && source && loaded.blob === source.blob ? loaded.waveform : null;
}

/**
 * The clip on its stretch of source: the audio as a waveform (the part
 * played so far in brand blue), the kept part between two trim handles (cut
 * pauses hatched when jump cuts are on), and the playhead. Drag the handles
 * to trim, the track to scrub; hovering shows the word said there.
 */
function Timeline({
  from,
  to,
  start,
  end,
  time,
  words,
  waveform,
  kept,
  disabled,
  onSeek,
  onTrim,
}: {
  from: number;
  to: number;
  start: number;
  end: number;
  time: number;
  words: TranscriptWord[];
  waveform: Waveform | null;
  kept: [number, number][] | null;
  disabled: boolean;
  onSeek: (time: number) => void;
  onTrim: (edge: "start" | "end", time: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const span = Math.max(0.001, to - from);
  const pct = (t: number) => ((Math.min(to, Math.max(from, t)) - from) / span) * 100;
  const timeAt = (clientX: number) => {
    const rect = ref.current!.getBoundingClientRect();
    return from + Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * span;
  };
  const track = (event: React.PointerEvent<HTMLElement>, apply: (t: number) => void) => {
    if (disabled) return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    apply(timeAt(event.clientX));
    const move = (e: PointerEvent) => apply(timeAt(e.clientX));
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };
  const visible = useMemo(() => words.filter((w) => w[1] > from && w[0] < to), [words, from, to]);
  const cuts = useMemo(() => {
    if (!kept) return [];
    const gaps: [number, number][] = [];
    let cursor = start;
    for (const [a, b] of kept) {
      if (a - cursor > 0.05) gaps.push([cursor, a]);
      cursor = b;
    }
    if (end - cursor > 0.05) gaps.push([cursor, end]);
    return gaps;
  }, [kept, start, end]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The bars' heights, morphed to whenever they change (in from flat at first,
  // then from the stand-in to the real audio), sweeping left to right.
  const target = useMemo(
    () => waveLevels(Math.max(0, Math.floor(width / WAVE_STEP)), from, to, waveform, visible),
    [width, from, to, waveform, visible]
  );
  const shown = useRef<Float32Array>(new Float32Array(0));
  const view = useRef({ from, to, start, end, time, kept });
  useEffect(() => {
    view.current = { from, to, start, end, time, kept };
    const canvas = canvasRef.current;
    if (canvas && shown.current.length) paintWave(canvas, shown.current, view.current);
  }, [from, to, start, end, time, kept]);
  // The bars take their ink from the theme, so a theme switch repaints them.
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const canvas = canvasRef.current;
      if (canvas && shown.current.length) paintWave(canvas, shown.current, view.current);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const before = shown.current.length === target.length ? shown.current : new Float32Array(target.length);
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const next = new Float32Array(target.length);
      let done = true;
      for (let i = 0; i < target.length; i++) {
        const delay = (i / Math.max(1, target.length)) * 180;
        const p = Math.min(1, Math.max(0, (now - began - delay) / WAVE_MORPH_MS));
        if (p < 1) done = false;
        const eased = 1 - (1 - p) ** 3;
        next[i] = before[i] + (target[i] - before[i]) * eased;
      }
      shown.current = next;
      paintWave(canvas, next, view.current);
      if (!done) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const said =
    hover === null
      ? null
      : (visible.find((w) => hover >= w[0] && hover < w[1]) ??
        visible.find((w) => Math.abs(hover - (w[0] + w[1]) / 2) < 0.25) ??
        null);

  const handle = (edge: "start" | "end") => (
    <span
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={edge === "start" ? "Clip start" : "Clip end"}
      aria-valuemin={edge === "start" ? from : start + MIN_CLIP_SECONDS}
      aria-valuemax={edge === "start" ? end - MIN_CLIP_SECONDS : to}
      aria-valuenow={edge === "start" ? start : end}
      aria-valuetext={formatClock(edge === "start" ? start : end)}
      onPointerDown={(event) => track(event, (t) => onTrim(edge, Math.round(t * 10) / 10))}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 2 : TRIM_STEP;
        const value = edge === "start" ? start : end;
        if (event.key === "ArrowLeft") onTrim(edge, value - step);
        else if (event.key === "ArrowRight") onTrim(edge, value + step);
        else return;
        event.preventDefault();
      }}
      className={cn(
        "absolute inset-y-0 z-10 flex w-3 cursor-ew-resize touch-none items-center justify-center bg-primary outline-none before:absolute before:inset-y-0 before:-inset-x-1.5 before:content-[''] focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 [@media(pointer:coarse)]:before:-inset-x-3.5",
        edge === "start" ? "-left-px rounded-l-[9px]" : "-right-px rounded-r-[9px]"
      )}
    >
      <span className="h-4 w-[2px] rounded-full bg-white/90" />
    </span>
  );

  return (
    <div
      ref={ref}
      onPointerDown={(event) => track(event, onSeek)}
      onPointerMove={(event) => !disabled && setHover(timeAt(event.clientX))}
      onPointerLeave={() => setHover(null)}
      className={cn(
        "relative h-14 min-w-0 flex-1 touch-none rounded-[10px] bg-(--app-fill)",
        disabled ? "opacity-50" : "cursor-pointer"
      )}
    >
      {/* the audio */}
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full text-heading dark:text-white"
      />
      {/* pauses the jump cuts drop */}
      {cuts.map(([a, b]) => (
        <span
          key={a}
          className="pointer-events-none absolute inset-y-0 bg-[repeating-linear-gradient(135deg,rgba(51,92,255,0.18)_0_3px,transparent_3px_6px)]"
          style={{ left: `${pct(a)}%`, width: `${pct(b) - pct(a)}%` }}
        />
      ))}
      {/* the kept part, between the handles */}
      <div
        className="absolute inset-y-0 rounded-[10px] border-y-2 border-primary bg-[linear-gradient(180deg,rgba(51,92,255,0.12),rgba(51,92,255,0.03))] shadow-[0_0_22px_-8px_rgba(51,92,255,0.7)]"
        style={{ left: `${pct(start)}%`, width: `${pct(end) - pct(start)}%` }}
      >
        {handle("start")}
        {handle("end")}
      </div>
      {/* where the pointer is, and the word said there */}
      {hover !== null && (
        <span
          className="pointer-events-none absolute inset-y-1 z-20 w-px -translate-x-1/2 bg-heading/40 dark:bg-white/40"
          style={{ left: `${pct(hover)}%` }}
        >
          <span
            className={cn(
              "absolute -top-9 inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-[7px] bg-[#0B0D12] px-2 text-[11px] text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)] ring-1 ring-white/10",
              // kept inside the track at its ends
              pct(hover) < 12 ? "left-0" : pct(hover) > 88 ? "right-0" : "left-1/2 -translate-x-1/2"
            )}
          >
            <span className="font-mono tabular-nums text-white/60">
              {hover < start ? "-" : ""}
              {formatClock(Math.abs(hover - start))}
            </span>
            {said && <span className="max-w-[140px] truncate font-semibold">{said[2]}</span>}
          </span>
        </span>
      )}
      {/* the playhead */}
      <span
        className="pointer-events-none absolute -bottom-1 -top-1 z-20 w-[2px] -translate-x-1/2 rounded-full bg-heading shadow-[0_0_0_1px_rgba(255,255,255,0.15)] dark:bg-white dark:shadow-[0_0_10px_rgba(255,255,255,0.45)]"
        style={{ left: `${pct(time)}%` }}
      >
        <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-heading dark:bg-white" />
      </span>
    </div>
  );
}
