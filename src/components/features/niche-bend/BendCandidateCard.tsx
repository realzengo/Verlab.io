"use client";

import { Bookmark, Loader2, RotateCw } from "lucide-react";
import type { NicheBendCandidate } from "@/lib/types";
import { INK_BUTTON } from "@/components/brand/BrandKit";
import { CreditCost } from "@/components/ui/CreditCost";
import { TOOL_CREDIT_COSTS } from "@/lib/config/pricing";
import { useFakeStepProgress } from "@/lib/niche-bend/useFakeStepProgress";
import { cn } from "@/lib/utils";

// The SOP is written in two long structured-output passes (hooks/structure,
// then frameworks/retention/reference) that together can take a few minutes —
// these phases give that wait a sense of real, ordered progress. The bar
// tops out at 92% rather than 100 so it never implies completion before the
// real result lands (see useFakeStepProgress).
const SOP_LOADING_PHASES = [
  "Reviewing the hook style",
  "Writing the hook playbook",
  "Mapping the script structure",
  "Building storytelling frameworks",
  "Finalizing retention mechanics",
];

const toolButton =
  "vs-tile h-9 min-w-9 shrink-0 cursor-pointer gap-1 rounded-full! text-subtle transition-colors hover:text-heading disabled:pointer-events-none disabled:opacity-50";

/** One bend as one large card of the choose step. */
export function BendCandidateCard({
  candidate,
  saved,
  regenerating,
  generatingSop,
  locked,
  onToggleSaved,
  onRegenerate,
  onUseNow,
}: {
  candidate: NicheBendCandidate;
  saved: boolean;
  regenerating: boolean;
  /** This bend's own SOP is being generated — swaps its titles and actions for the progress. */
  generatingSop: boolean;
  /** Another bend's SOP is generating — mutes this one so it can't be used. */
  locked: boolean;
  onToggleSaved: () => void;
  onRegenerate: () => void;
  onUseNow: () => void;
}) {
  const busy = regenerating || locked;

  const phaseIndex = useFakeStepProgress(generatingSop, SOP_LOADING_PHASES.length, {
    minDelayMs: 12_000,
    maxDelayMs: 18_000,
  });
  const sopProgress = (phaseIndex / (SOP_LOADING_PHASES.length - 1)) * 92;

  return (
    <div
      className={cn(
        "vs-group flex min-h-[380px] flex-col rounded-[20px]! p-5 transition-opacity duration-200 sm:p-6",
        locked && "pointer-events-none opacity-40"
      )}
    >
      <div className="flex min-h-9 items-center justify-between gap-2">
        <span className="text-[13px] text-subtle">{candidate.angle}</span>
        {!generatingSop && !regenerating && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={onToggleSaved}
              aria-label={saved ? "Saved" : "Save this bend"}
              aria-pressed={saved}
              title={saved ? "Saved" : "Save this bend"}
              className={cn(toolButton, saved && "text-primary hover:text-primary")}
            >
              <Bookmark className={cn("h-4 w-4", saved && "fill-current")} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onRegenerate}
              aria-label={`Regenerate this bend, ${TOOL_CREDIT_COSTS.nicheBend.regenerateCandidate} credit`}
              title={`Regenerate this bend · ${TOOL_CREDIT_COSTS.nicheBend.regenerateCandidate} credits`}
              className={cn(toolButton, "px-2.5")}
            >
              <RotateCw className="h-4 w-4" strokeWidth={1.75} />
              <CreditCost
                amount={TOOL_CREDIT_COSTS.nicheBend.regenerateCandidate}
                bullet={false}
                className="text-xs tabular-nums [&_svg]:h-3 [&_svg]:w-3"
              />
            </button>
          </div>
        )}
      </div>
      <h3 className="vs-title mt-5 text-balance text-[32px] leading-[0.98] sm:text-[38px] text-heading">
        {candidate.nicheName}
      </h3>

      {generatingSop ? (
        <div className="mt-4" role="status" aria-live="polite">
          <p className="text-[14.5px] font-medium text-heading">Writing your SOP</p>
          <p className="mt-1 text-[14.5px] text-subtle">{SOP_LOADING_PHASES[phaseIndex]}</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-heading/10">
            <div
              className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `scaleX(${Math.max(sopProgress, 6) / 100})` }}
            />
          </div>
          <p className="mt-3 text-[13px] text-subtle">This can take a couple of minutes</p>
        </div>
      ) : (
        <>
          <ul className={cn("mt-4 flex flex-col gap-2.5 transition-opacity duration-200", regenerating && "opacity-40")}>
            {candidate.exampleTitles.map((title, i) => (
              <li key={i} className="text-[15px] leading-6 text-body">
                {title}
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-8">
            {regenerating ? (
              <span className="flex h-11 items-center justify-center gap-2 text-sm text-subtle" role="status">
                <Loader2 className="h-4 w-4 animate-spin" />
                Regenerating this bend
              </span>
            ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onUseNow}
                  title="Generate a full SOP for this bend"
                  className={cn(INK_BUTTON, "h-11 w-full text-sm")}
                >
                  Get SOP
                  <CreditCost
                    amount={TOOL_CREDIT_COSTS.nicheBend.sop}
                    bullet={false}
                    className="text-xs tabular-nums opacity-60 [&_svg]:h-3 [&_svg]:w-3"
                  />
                </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
