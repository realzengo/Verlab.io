"use client";

import { Bookmark, Loader2, RotateCw } from "lucide-react";
import type { NicheBendCandidate } from "@/lib/types";
import { INK_BUTTON } from "@/components/brand/BrandKit";
import { CreditCost } from "@/components/ui/CreditCost";
import { TOOL_CREDIT_COSTS } from "@/lib/config/pricing";
import { BendArt } from "./BendArt";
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
  "flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-white text-[#5b6069] outline-none transition-colors hover:text-[#131416] focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50";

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
        "bend-card vs-viewer flex flex-col rounded-[24px]! p-2 transition-opacity duration-200",
        locked && "pointer-events-none opacity-40"
      )}
    >
      <div className="bend-stage h-[196px] shrink-0 rounded-[17px] sm:h-[220px]">
        <BendArt angle={candidate.angle} className="absolute inset-0 m-auto h-[86%]" />
        <span className="absolute left-3 top-3 flex h-8 items-center rounded-full bg-white px-3 text-[13px] font-semibold text-[#131416]">{candidate.angle}</span>
        {!generatingSop && !regenerating && (
          <div className="absolute right-3 top-3 flex items-center gap-1.5">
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
      <div className="flex flex-1 flex-col px-3 pb-3 pt-5 sm:px-4 sm:pb-4">
      <h3 className="vs-title text-balance text-[26px] leading-none text-heading sm:text-[30px]">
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
          <ul className={cn("mt-3.5 flex flex-col divide-y divide-(--vs-line-soft) transition-opacity duration-200", regenerating && "opacity-40")}>
            {candidate.exampleTitles.map((title, i) => (
              <li key={i} className="py-2.5 text-[15px] leading-[22px] text-body">
                {title}
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-5">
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
    </div>
  );
}
