"use client";

import type { PricingFrequency } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PricingFrequencyToggle({
  frequency,
  onChange,
  savePercent,
}: {
  frequency: PricingFrequency;
  onChange: (frequency: PricingFrequency) => void;
  /** Shown as a "Save up to X%" pill when set. */
  savePercent?: number;
}) {
  const yearly = frequency === "yearly";
  const label = (value: PricingFrequency, text: string) => (
    <button
      type="button"
      aria-pressed={frequency === value}
      onClick={() => onChange(value)}
      className={cn("h-full rounded-md outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-primary", frequency === value ? "text-heading" : "text-subtle hover:text-heading")}
    >
      {text}
    </button>
  );
  return (
    <div className="mb-8 flex justify-center sm:mb-10">
      <div className="inline-flex h-11 items-center gap-2.5 rounded-[14px] px-4 text-sm font-medium shadow-[inset_0_0_0_1.5px_var(--vs-line)]" role="group" aria-label="Billing period">
        {label("monthly", "Monthly")}
        <button
          type="button"
          role="switch"
          aria-checked={yearly}
          aria-label="Bill yearly"
          onClick={() => onChange(yearly ? "monthly" : "yearly")}
          className={cn("relative h-6 w-10 shrink-0 rounded-full outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2", yearly ? "bg-primary" : "bg-heading/20")}
        >
          <span className={cn("absolute left-[3px] top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]", yearly && "translate-x-4")} />
        </button>
        {label("yearly", "Annual")}
        {savePercent ? <span className="whitespace-nowrap font-semibold text-primary dark:text-[#5fa8ff]">Save up to {savePercent}%</span> : null}
      </div>
    </div>
  );
}
