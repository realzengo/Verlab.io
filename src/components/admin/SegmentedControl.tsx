"use client";

import { cn } from "@/lib/utils";

export interface SegmentItem {
  id: string;
  label: string;
  count?: number;
}

/**
 * Filters for a table: plain words, the chosen one on a soft plate.
 */
export function SegmentedControl({
  items,
  active,
  onChange,
  label,
}: {
  items: SegmentItem[];
  active: string;
  onChange: (id: string) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none]">
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-[13.5px] sm:px-3.5 font-medium transition-colors",
              isActive ? "bg-(--admin-fill-strong) text-heading" : "text-subtle hover:text-heading"
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={cn("tabular-nums", isActive ? "text-subtle" : "text-subtle/80")}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
