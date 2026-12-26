"use client";

import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
}

export function Tabs({
  items,
  active,
  onChange,
}: {
  items: TabItem[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="tablist" className="inline-flex h-10 items-center rounded-[12px] bg-(--vs-track) p-[3px]">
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
              "h-full rounded-[9px] px-4 text-sm font-medium transition-colors",
              isActive ? "bg-(--vs-panel) text-heading shadow-[0_1px_3px_rgba(12,12,12,0.12)] dark:bg-white/[0.14] dark:shadow-none" : "text-subtle hover:text-heading"
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
