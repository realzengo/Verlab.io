"use client";

import { useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Check, Link2, Loader2 } from "lucide-react";
import type { NicheBendJobStatus, NicheBendPlatform, NicheBendVideo, NicheBendVideoType } from "@/lib/types";
import { BezelPanel, INK_BUTTON, MonoChip } from "@/components/brand/BrandKit";
import { ToolStage } from "@/components/studio/ToolStage";
import { TikTokIcon, YouTubeIcon } from "@/components/landing/PlatformIcons";
import { PlasticButton } from "@/components/ui/plastic-button";
import { detectPlatform } from "@/lib/niche-bend/platform";
import { useFakeStepProgress } from "@/lib/niche-bend/useFakeStepProgress";
import { cn } from "@/lib/utils";
import { isValidUrl } from "@/lib/validation";
import { ManualPasteFallback } from "./ManualPasteFallback";

const LOADING_PHASES: { status: NicheBendJobStatus; label: string }[] = [
  { status: "opening_channel", label: "Opening the channel" },
  { status: "reading_videos", label: "Reading the top 10 videos" },
  { status: "identifying_format", label: "Identifying the format" },
  { status: "generating_bends", label: "Generating your niche bends" },
];

const VIDEO_TYPES: { id: NicheBendVideoType; label: string }[] = [
  { id: "shorts", label: "Shorts" },
  { id: "long-form", label: "Long-form" },
];

export type AnalyzeState = "idle" | "submitting" | "polling" | "error" | "manual-fallback";

interface StepAnalyzeProps {
  sourceUrl: string;
  onUrlChange: (url: string) => void;
  platform: NicheBendPlatform | null;
  videoType: NicheBendVideoType;
  onVideoTypeChange: (videoType: NicheBendVideoType) => void;
  analyzeState: AnalyzeState;
  errorMessage: string | null;
  onSubmit: () => void;
  onRetry: () => void;
  onShowManualFallback: () => void;
  onManualSubmit: (videos: NicheBendVideo[]) => void;
  manualSubmitting: boolean;
}

// TikTok's note is black; on dark surfaces it takes the white of TikTok's own app icon.
const TIKTOK_ON_DARK = "dark:[&>g>path:last-child]:fill-white";

function PlatformMark({ platform, className }: { platform: NicheBendPlatform; className?: string }) {
  return platform === "youtube" ? (
    <YouTubeIcon className={className} />
  ) : (
    <TikTokIcon className={cn(className, TIKTOK_ON_DARK)} />
  );
}

export function StepAnalyze({
  sourceUrl,
  onUrlChange,
  platform,
  videoType,
  onVideoTypeChange,
  analyzeState,
  errorMessage,
  onSubmit,
  onRetry,
  onShowManualFallback,
  onManualSubmit,
  manualSubmitting,
}: StepAnalyzeProps) {
  const detected = platform ?? detectPlatform(sourceUrl);
  const trimmedUrl = sourceUrl.trim();
  const urlFormatValid = trimmedUrl.length === 0 || isValidUrl(trimmedUrl);
  const showValidation = trimmedUrl.length > 0 && !detected;
  const showUrlFormatError = trimmedUrl.length > 0 && Boolean(detected) && !urlFormatValid;
  const canSubmit = Boolean(detected) && urlFormatValid && analyzeState !== "submitting";
  const phaseIndex = useFakeStepProgress(analyzeState === "polling", LOADING_PHASES.length);
  const showForm = analyzeState === "idle" || analyzeState === "submitting" || analyzeState === "error";
  // The Analyze button stays in full brand color; pressing it without a
  // usable link explains what's missing instead of the button looking dead.
  const [attempted, setAttempted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const missingLink = attempted && trimmedUrl.length === 0;

  return (
    <div className="animate-bend-in">
      <ToolStage
        pill={
          <>
            Works with <YouTubeIcon className="h-4 w-4" /> YouTube <TikTokIcon className={cn("h-4 w-4", TIKTOK_ON_DARK)} /> TikTok
          </>
        }
        accent="Niche Bending"
        accent3d="bending"
        text="Paste a channel that's winning. Verlab finds its format and bends it into three new niches for you."
        cards={[
          { scene: "fisherman", tag: "Original", line: "Untold sea stories" },
          { scene: "astronaut", tag: "Bend 1", line: "Untold space stories" },
          { scene: "surfer", tag: "Bend 2", line: "Untold surf stories" },
          { scene: "dancer", tag: "Bend 3", line: "Untold stage stories" },
        ]}
        titleClass="w-[min(86vw,640px)]"
      >
        {showForm && (
          <>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (canSubmit) {
                  onSubmit();
                  return;
                }
                setAttempted(true);
                inputRef.current?.focus();
              }}
              className="vs-composer relative rounded-[24px] p-2.5 text-left"
            >
              <div className="flex items-center gap-3 pl-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                  {detected ? (
                    <PlatformMark platform={detected} className="h-[18px] w-[18px]" />
                  ) : (
                    <Link2 className="h-[18px] w-[18px] text-subtle" strokeWidth={1.75} />
                  )}
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="url"
                  autoCapitalize="off"
                  autoCorrect="off"
                  value={sourceUrl}
                  onChange={(event) => onUrlChange(event.target.value)}
                  placeholder="Paste a channel link"
                  aria-label="Channel link"
                  aria-invalid={missingLink || showValidation || showUrlFormatError}
                  className="h-14 min-w-0 flex-1 bg-transparent text-[17px] text-heading outline-none placeholder:text-subtle"
                />
                <PlasticButton
                  type="submit"
                  className="h-12 shrink-0 rounded-[14px]! px-6! text-[15px]!"
                  text="Analyze"
                  trailing={<ArrowRight className="h-4 w-4" strokeWidth={2} />}
                  loading={analyzeState === "submitting"}
                  loadingText="Starting"
                />
              </div>
            </form>

            {/* One line under the field so nothing jumps: what's wrong with
                the link, the detected platform with its video type, or which
                platforms work. */}
            <div className="mt-4 flex min-h-8 flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm">
              {missingLink ? (
                <p className="text-danger">Paste a YouTube or TikTok channel link first</p>
              ) : showValidation ? (
                <p className="text-danger">Paste a full YouTube or TikTok channel link</p>
              ) : showUrlFormatError ? (
                <p className="text-danger">That doesn&apos;t look like a valid link</p>
              ) : detected ? (
                <>
                  <span className="flex items-center gap-1.5 font-medium text-heading">
                    <PlatformMark platform={detected} className="h-4 w-4" />
                    {detected === "youtube" ? "YouTube channel" : "TikTok channel"}
                  </span>
                  {detected === "youtube" && (
                    <div
                      role="radiogroup"
                      aria-label="Video type"
                      className="inline-flex items-center gap-0.5 rounded-[12px] bg-(--vs-track) p-[3px]"
                    >
                      {VIDEO_TYPES.map((type) => {
                        const active = videoType === type.id;
                        return (
                          <button
                            key={type.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onVideoTypeChange(type.id)}
                            className={cn(
                              "h-8 rounded-[9px] px-3.5 text-[13px] font-medium transition-colors duration-150",
                              active
                                ? "bg-(--vs-panel) text-heading shadow-[0_1px_3px_rgba(12,12,12,0.12)] dark:bg-white/[0.14] dark:shadow-none"
                                : "text-subtle hover:text-heading"
                            )}
                          >
                            {type.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : null}
            </div>

            {analyzeState === "error" && (
              <div className="mt-4 rounded-2xl border border-danger/20 bg-danger-tint px-5 py-4 text-left">
                <p className="flex items-start gap-2.5 text-[15px] text-heading">
                  <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0 text-danger" strokeWidth={1.75} />
                  {errorMessage ?? "Something went wrong"}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3 pl-7">
                  <button type="button" onClick={onRetry} className={cn(INK_BUTTON, "h-10 px-5 text-sm")}>
                    Try again
                  </button>
                  <button
                    type="button"
                    onClick={onShowManualFallback}
                    className="text-sm font-medium text-heading underline-offset-4 hover:underline"
                  >
                    Paste videos manually
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {analyzeState === "polling" && (
          <BezelPanel>
            <div className="flex items-center justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-6">
              <p className="min-w-0 truncate text-sm font-medium text-heading">
                Reading {trimmedUrl.replace(/^https?:\/\/(www\.)?/, "")}
              </p>
              <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-subtle">
                Step {Math.min(phaseIndex + 1, LOADING_PHASES.length)} of {LOADING_PHASES.length}
              </span>
            </div>
            <ol className="divide-y divide-hairline" aria-live="polite">
              {LOADING_PHASES.map((phase, i) => {
                const isDone = phaseIndex > i;
                const isCurrent = phaseIndex === i;
                return (
                  <li key={phase.status} className="flex items-center gap-4 px-5 py-3.5 sm:px-6">
                    <MonoChip className={cn(isCurrent && "border-primary/30 text-primary")}>0{i + 1}</MonoChip>
                    <span
                      className={cn(
                        "flex-1 text-left text-[15px]",
                        isCurrent ? "font-medium text-heading" : isDone ? "text-body" : "text-subtle"
                      )}
                    >
                      {phase.label}
                    </span>
                    {isCurrent ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    ) : isDone ? (
                      <Check className="h-4 w-4 text-success" strokeWidth={2} />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </BezelPanel>
        )}

        {analyzeState === "manual-fallback" && (
          <BezelPanel innerClassName="p-6 text-left">
            <ManualPasteFallback onSubmit={onManualSubmit} submitting={manualSubmitting} />
          </BezelPanel>
        )}
      </ToolStage>
    </div>
  );
}
