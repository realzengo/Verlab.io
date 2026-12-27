"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// The pieces every list of past work is built from: word tabs, a plain
// dropdown, and a wall of columns where each item keeps its own shape.

export function PillTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="-mx-1 flex min-w-0 gap-1 overflow-x-auto p-1 [scrollbar-width:none]">
      {tabs.map((tab) => (
        <button key={tab.value} type="button" aria-pressed={tab.value === value} onClick={() => onChange(tab.value)} className="vs-pill-tab">
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function QuietSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  // Opens towards the roomier side, so it never leaves a phone's screen.
  const [toRight, setToRight] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setToRight(box.left + box.width / 2 < window.innerWidth / 2);
          setOpen((prev) => !prev);
        }}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn("vs-pill-tab inline-flex items-center gap-1.5 text-heading!", open && "bg-(--vs-grey)")}
      >
        <span className="max-w-[150px] truncate">{options.find((option) => option.value === value)?.label ?? label}</span>
        <ChevronDown className={cn("h-4 w-4 text-subtle transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div role="listbox" aria-label={label} className={cn("vs-pop vs-pop-in absolute top-full z-40 mt-1.5 max-h-72 w-52 overflow-y-auto rounded-2xl p-1.5", toRight ? "left-0" : "right-0")}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-sm transition-colors hover:bg-(--vs-fill)",
                option.value === value ? "font-medium text-heading" : "text-body hover:text-heading"
              )}
            >
              <span className="truncate">{option.label}</span>
              {option.value === value && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const STOPS: [string, number][] = [
  ["(min-width: 1536px)", 6],
  ["(min-width: 1200px)", 5],
  ["(min-width: 960px)", 4],
  ["(min-width: 640px)", 3],
];

function subscribe(onChange: () => void) {
  const queries = STOPS.map(([query]) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener("change", onChange));
  return () => queries.forEach((query) => query.removeEventListener("change", onChange));
}

const columnsNow = () => STOPS.find(([query]) => window.matchMedia(query).matches)?.[1] ?? 2;

/** Deals items out left to right, so the newest stay along the top. */
export function Masonry({ children }: { children: ReactNode[] }) {
  const count = useSyncExternalStore(subscribe, columnsNow, () => 5);
  return (
    <div className="flex items-start gap-2.5 sm:gap-3.5">
      {Array.from({ length: count }, (_, column) => (
        <div key={column} className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-3.5">
          {children.filter((_, index) => index % count === column)}
        </div>
      ))}
    </div>
  );
}
