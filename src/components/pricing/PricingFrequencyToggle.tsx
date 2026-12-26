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
  return (
    <div className="mb-8 flex justify-center sm:mb-10">
      <div className="inline-flex h-10 items-center vs-edge rounded-full p-[3px]" role="group" aria-label="Billing period">
        {(["monthly", "yearly"] as const).map((value) => {
          const active = frequency === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(value)}
              className={cn(
                "flex h-full items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors duration-300",
                active ? "bg-[#131416] text-white dark:bg-white dark:text-[#131416]" : "text-subtle hover:text-heading"
              )}
            >
              {value === "monthly" ? "Monthly" : "Annual"}
              {value === "yearly" && savePercent ? (
                <span className="text-xs font-semibold text-primary dark:text-[#5c86ff] in-aria-pressed:text-[#7c9dff] dark:in-aria-pressed:text-[#1a4bff]">
                  Save up to {savePercent}%
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
