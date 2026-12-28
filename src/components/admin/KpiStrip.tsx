import { Children, type ReactNode } from "react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { AnimatedNumber } from "@/components/admin/AnimatedNumber";
import { cn } from "@/lib/utils";

/** A page's headline numbers: a row of cards, one figure each. */
export function KpiStrip({ children }: { children: ReactNode }) {
  const count = Children.count(children);
  return (
    <div className={cn("grid grid-cols-2 gap-2.5 sm:gap-4", count === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-4")}>
      {children}
    </div>
  );
}

export interface KpiDelta {
  /** Signed, e.g. "+12" or "−3.4%". */
  value: string;
  /** What the change is measured against, e.g. "vs yesterday". */
  label?: string;
  direction?: "up" | "down" | "flat";
  /** Color = direction × whether that direction is good. */
  sentiment?: "positive" | "negative" | "neutral";
}

export type KpiTone = "positive" | "warning" | "negative" | "neutral";

/** Status ink for the figure. */
const TONE_TEXT: Record<KpiTone, string> = {
  positive: "text-success",
  warning: "text-warning",
  negative: "text-danger",
  neutral: "text-heading",
};

/**
 * Which way a rate reads: good at or past `good`, a warning down to `warn`,
 * bad past that. `higherIsBetter: false` flips it for error and churn rates.
 */
export function rateTone(value: number | null, good: number, warn: number, higherIsBetter = true): KpiTone {
  if (value === null || Number.isNaN(value)) return "neutral";
  if (higherIsBetter) return value >= good ? "positive" : value >= warn ? "warning" : "negative";
  return value <= good ? "positive" : value <= warn ? "warning" : "negative";
}

export function Kpi({
  label,
  value,
  delta,
  footnote,
  indicator,
  icon: Icon,
  accent = false,
  tone,
}: {
  label: string;
  value: ReactNode;
  delta?: KpiDelta;
  footnote?: ReactNode;
  /** Small live mark beside the label. */
  indicator?: ReactNode;
  /** A Phosphor icon (from "@phosphor-icons/react/dist/ssr"); drawn filled. */
  icon?: PhosphorIcon;
  /** The page's lead figure: the whole card is lit blue. */
  accent?: boolean;
  /**
   * Whether the figure is good news: green, amber or red ink. Left out, it
   * stays in plain ink.
   */
  tone?: KpiTone;
}) {
  const isWord = typeof value === "string" && !/^[$€£−-]?\d/.test(value);
  const context = [delta ? `${delta.value}${delta.label ? ` ${delta.label}` : ""}` : null, footnote]
    .filter(Boolean)
    .join(" · ");
  const status: KpiTone = tone ?? "neutral";
  const change: KpiTone = delta?.sentiment ?? "neutral";
  return (
    // Label and icon on top, the figure under them, then what it moved by.
    <div className={cn("admin-figure flex min-h-[132px] min-w-0 flex-col p-4 sm:min-h-[148px] sm:p-5", accent && "admin-figure-lead")}>
      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1.5 pt-1.5 text-[13px] font-medium leading-5 text-subtle sm:text-[14px]">
          <span className="truncate">{label}</span>
          {indicator}
        </p>
        {Icon && (
          <span aria-hidden="true" className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] sm:h-9 sm:w-9 sm:rounded-[11px]", accent ? "bg-white/20 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]" : "admin-tile text-heading")}>
            <Icon className="h-[18px] w-[18px]" weight="fill" />
          </span>
        )}
      </div>
      <p
        className={cn(
          "mt-auto truncate pt-4 font-semibold leading-none tracking-[-0.04em]",
          isWord ? "text-[19px] sm:text-[24px]" : "text-[27px] sm:text-[34px]",
          TONE_TEXT[status]
        )}
      >
        {typeof value === "string" ? <AnimatedNumber value={value} /> : value}
      </p>
      <p title={context || undefined} className="mt-2.5 min-h-5 truncate text-[12px] leading-5 text-subtle sm:text-[13px]">
        {delta && (
          <>
            <span className={cn("font-medium", change === "neutral" ? "text-body" : TONE_TEXT[change])}>{delta.value}</span>
            {delta.label && ` ${delta.label}`}
          </>
        )}
        {delta && footnote && " · "}
        {footnote}
      </p>
    </div>
  );
}

/** Formats a signed integer change for a KPI delta. */
export function signed(n: number, suffix = ""): string {
  if (n === 0) return `0${suffix}`;
  return `${n > 0 ? "+" : "−"}${Math.abs(n).toLocaleString("en-US")}${suffix}`;
}
