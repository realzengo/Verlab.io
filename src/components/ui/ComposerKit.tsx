"use client";

import { Sparkles } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { PlasticButton } from "@/components/ui/plastic-button";

// The generator composer shared by the image and video pages, in the
// BrandKit bezel: a gray rim holding a white prompt sheet (what to make,
// plus Generate), with the render settings on a quiet tray along the rim's
// foot (PillDropdown variant="tray" chips).

export const COMPOSER_RIM =
  "rounded-[24px] border border-(--vs-line-soft) bg-(--vs-panel) p-1.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.25)] nest-r-24 nest-b-1 nest-p-1.5 dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.05)]";

/** The white sheet without a focus state -- for a rim that holds settings rather than a prompt. */
export const COMPOSER_SHEET_STATIC =
  "rounded-nested-18 border border-(--vs-line-soft) bg-(--vs-fill)";

/** The white prompt sheet; pair with px-5 so the tray's chips land on its text column. */
export const COMPOSER_SHEET =
  COMPOSER_SHEET_STATIC +
  " transition-[border-color,box-shadow] duration-150 focus-within:border-primary/60";

/** A hairline between sections inside a sheet. */
export const SHEET_RULE = "border-(--vs-line-soft)";

/** The settings tray: px-[11px] plus a tray chip's own 10px puts each chip's content on the sheet's px-5 text column. */
export const COMPOSER_TRAY = "flex flex-wrap items-center gap-1.5 px-1.5 pb-0.5 pt-2";

/** A hairline between tray groups (the model, then its settings). */
export const COMPOSER_TRAY_RULE = "mx-1 h-4 w-px bg-(--vs-line)";

/** The prompt field of a control panel. */
export const PROMPT_BOX =
  "rounded-2xl border border-(--vs-line-soft) bg-(--vs-fill) transition-colors duration-150 focus-within:border-primary/60";

/** The foot of a control panel: a hint when something is missing, then the wide Generate button. */
export function GenerateFoot({ text = "Generate", loadingText, hint, loading, disabled, onClick, cost }: { text?: string; loadingText?: string; hint: string | null; loading: boolean; disabled?: boolean; onClick: () => void; /** `null` hides the price. */ cost: ReactNode }) {
  return (
    <div className="mt-auto pt-2">
      {hint && (
        <p role="status" className="pb-2 text-center text-[13px] text-subtle">
          {hint}
        </p>
      )}
      <PlasticButton
        text={text}
        loadingText={loadingText}
        loading={loading}
        disabled={disabled}
        onClick={onClick}
        trailing={
          cost === null ? undefined : (
            <span className="ml-1 inline-flex items-center gap-1 text-white/85">
              <Sparkles className="h-4 w-4" />
              {cost}
            </span>
          )
        }
        className="h-12 w-full text-base"
      />
    </div>
  );
}

const KEYCAP =
  "inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-(--vs-line-soft) bg-(--vs-fill) px-1 text-xs font-medium text-subtle";

// The keycap reads Ctrl off Apple platforms (⌘ on the server).
const noopSubscribe = () => () => {};
function useModKey() {
  return useSyncExternalStore(
    noopSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl"),
    () => "⌘"
  );
}

/**
 * Sits left of Generate: the ⌘↵ keycaps, or a short hint when Generate was
 * pressed with nothing to send. Generate itself never greys out -- it
 * points at what's missing instead (same as /bend).
 */
export function SubmitHint({ hint }: { hint: string | null }) {
  const modKey = useModKey();
  if (hint) {
    return (
      <span role="status" className="text-[13px] text-subtle">
        {hint}
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="hidden items-center gap-1 lg:flex">
      <kbd className={KEYCAP}>{modKey}</kbd>
      <kbd className={KEYCAP}>↵</kbd>
    </span>
  );
}
