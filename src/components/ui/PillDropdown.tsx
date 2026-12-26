"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared glassy pill styling so the toolbar buttons that live outside this
 * component (ref-image upload, settings) read as one continuous, premium
 * control bar rather than a mix of flat and glass surfaces. */
export const GLASS_PILL_BASE =
  "flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] border px-2.5 py-1 text-xs font-medium tracking-[-0.01em] outline-none transition-all duration-200 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50";

// Opaque-leaning (not translucent) on purpose: these pills sit on top of an
// already-frosted parent panel, so a genuinely translucent fill just
// disappears into it. The "glass" read instead comes from the crisp edge
// (visible border + inset top highlight) and a real contact shadow that
// lifts each pill off the surface -- the macOS Control Center / Raycast
// look, not a see-through one.
export const GLASS_PILL_IDLE = cn(
  "border-(--vs-line-soft) bg-(--vs-fill) text-heading hover:bg-(--vs-fill-hover)",
);

export const GLASS_PILL_FOCUS =
  "focus-visible:ring-2 focus-visible:ring-blue-400/50 focus-visible:ring-offset-1 focus-visible:ring-offset-white dark:focus-visible:ring-blue-500/40 dark:focus-visible:ring-offset-zinc-950";

export const GLASS_PILL_ACTIVE =
  "!border-(--vs-line) !bg-(--vs-fill-hover)";

export const GLASS_PANEL =
  "vs-pop";

/** The quiet "tray" look: borderless chips sitting on a composer's gray rim
 * (the image generator's settings tray). Hover is a neutral fill; an open
 * chip lifts onto a white surface. No blue until something is chosen. */
export const TRAY_CHIP =
  "flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-(--vs-fill) px-2.5 text-[13px] font-medium text-heading outline-none transition-colors duration-150 hover:bg-(--vs-fill-hover) focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

export const TRAY_CHIP_OPEN =
  "!bg-(--vs-fill-hover)";

export const TRAY_PANEL =
  "vs-pop";

/** A row in a TRAY_PANEL menu. */
export const TRAY_MENU_ITEM =
  "flex w-full items-center gap-2.5 rounded-nested-10 px-2.5 py-2 text-left text-[13px] font-medium text-body transition-colors duration-150 hover:bg-[var(--app-fill)] hover:text-heading disabled:pointer-events-none disabled:opacity-50";

/** A quiet ghost button inside a composer's white sheet (attach references). */
export const SHEET_BUTTON =
  "flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] px-2 text-[13px] font-medium text-body outline-none transition-colors duration-150 hover:bg-[var(--app-fill)] hover:text-heading focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

export const SHEET_BUTTON_OPEN = "bg-[var(--app-fill)] text-heading";

/** A small app-icon tile for a model logo inside a tray chip or menu row. */
export const TRAY_ICON_TILE =
  "flex shrink-0 items-center justify-center text-heading bg-(--vs-fill) shadow-[inset_0_0_0_0.5px_var(--vs-line)]";

/** A tall settings row: a faint label over its value, chevron at the end. */
export const FIELD_ROW =
  "vs-set flex h-14 w-full min-w-0 items-center gap-2.5 px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

export function FieldText({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-xs leading-4 text-subtle">{label}</span>
      <span className="block truncate text-[13px] font-medium leading-[18px] text-heading">{children}</span>
    </span>
  );
}

interface PillDropdownOption {
  value: string;
  label: string;
  icon?: string;
  invertDark?: boolean;
  description?: string;
  ratio?: string;
}

function RatioIcon({
  ratio,
  className,
}: {
  ratio: string;
  className?: string;
}) {
  const [w, h] = ratio.split(":").map(Number);
  const size = 12;
  const width = w >= h ? size : Math.max(3, Math.round((size * w) / h));
  const height = h >= w ? size : Math.max(3, Math.round((size * h) / w));

  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        width,
        height,
        display: "inline-block",
        borderRadius: 2,
        border: "1.5px solid currentColor",
      }}
    />
  );
}

interface PillDropdownProps {
  value: string;
  options: PillDropdownOption[];
  onChange: (value: string) => void;
  className?: string;
  labelPrefix?: string;
  /** Fixed leading icon shown before the value, independent of the selected option (e.g. a clock for duration). */
  icon?: LucideIcon;
  /** Opens the menu above the trigger instead of below -- for pills docked near the bottom of a panel (e.g. a generator modal's control bar) where a downward menu would overflow. */
  openUp?: boolean;
  /** "glass" (default) is the bordered pill; "tray" is the quiet chip for a composer's settings tray; "field" is a tall labelled row (labelPrefix is its label). */
  variant?: "glass" | "tray" | "field";
}

export function PillDropdown({
  value,
  options,
  onChange,
  className,
  labelPrefix,
  icon: Icon,
  openUp = false,
  variant = "glass",
}: PillDropdownProps) {
  const field = variant === "field";
  const tray = variant !== "glass";
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const current = options.find((option) => option.value === value);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "group",
          field
            ? cn(FIELD_ROW, open && "!bg-(--vs-fill-hover)")
            : tray
            ? cn(TRAY_CHIP, open && TRAY_CHIP_OPEN)
            : cn(GLASS_PILL_BASE, GLASS_PILL_IDLE, GLASS_PILL_FOCUS, open && GLASS_PILL_ACTIVE),
        )}
      >
        {Icon && (
          <Icon className={cn("shrink-0", tray ? "h-4 w-4 text-subtle" : "h-3 w-3 text-subtle")} />
        )}
        {current?.icon && (
          <span
            className={
              tray
                ? cn(TRAY_ICON_TILE, "h-[18px] w-[18px] rounded-[5px]")
                : "flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-(--vs-fill) ring-1 ring-slate-900/[0.04] dark:ring-white/[0.06]"
            }
          >
            <Image
              src={current.icon}
              alt=""
              width={11}
              height={11}
              className={cn(
                "h-[11px] w-[11px] shrink-0 object-contain",
                current.invertDark && "dark:invert",
              )}
            />
          </span>
        )}
        {current?.ratio && (
          <span
            className={cn(
              "flex h-4 w-4 shrink-0 items-center justify-center",
              tray ? "text-subtle" : "text-subtle",
            )}
          >
            <RatioIcon ratio={current.ratio} />
          </span>
        )}
        {field ? (
          <FieldText label={labelPrefix ?? ""}>{current?.label ?? value}</FieldText>
        ) : (
        <span className={cn("whitespace-nowrap", !tray && "tracking-[-0.01em]")}>
          {labelPrefix && (
            <span className={tray ? "font-normal text-subtle" : "text-subtle"}>
              {labelPrefix}{" "}
            </span>
          )}
          <span
            className={
              labelPrefix && !tray
                ? "font-semibold text-heading"
                : undefined
            }
          >
            {current?.label ?? value}
          </span>
        </span>
        )}
        <ChevronDown
          className={cn(
            "shrink-0 transition-transform duration-200",
            tray ? "h-3.5 w-3.5 text-subtle" : "h-3 w-3 text-subtle",
            open && "rotate-180",
            open && !tray && "text-heading",
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: openUp ? 6 : -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: openUp ? 4 : -4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "absolute left-0 z-50 max-h-80 w-max min-w-[11rem] overflow-y-auto overscroll-contain rounded-2xl p-1.5 nest-r-16 nest-b-1 nest-p-1.5",
              openUp
                ? "bottom-full mb-2 origin-bottom-left"
                : "top-full mt-2 origin-top-left",
              tray ? TRAY_PANEL : GLASS_PANEL,
            )}
          >
            {options.map((option) => {
              const selected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full min-w-0 items-center text-left transition-colors duration-150 nest-r-9 nest-p-2.5",
                    tray
                      ? cn(
                          "gap-2.5 rounded-nested-10 px-2.5 py-2 text-[13px]",
                          selected
                            ? "bg-[var(--app-fill)] font-medium text-heading"
                            : "text-body hover:bg-[var(--app-fill)] hover:text-heading",
                        )
                      : cn(
                          "gap-2.5 rounded-xl px-3 py-2 text-sm",
                          selected
                            ? "bg-(--vs-fill-hover) font-medium text-heading"
                            : "text-body hover:bg-(--vs-fill-hover)",
                        ),
                  )}
                >
                  {option.icon && (
                    <span
                      className={
                        tray
                          ? cn(TRAY_ICON_TILE, "h-7 w-7 rounded-nested-8")
                          : cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1",
                              selected
                                ? "bg-white ring-blue-500/20 dark:bg-zinc-800 dark:ring-blue-400/20"
                                : "bg-(--vs-fill) ring-slate-900/[0.04] dark:ring-white/[0.06]",
                            )
                      }
                    >
                      <Image
                        src={option.icon}
                        alt=""
                        width={14}
                        height={14}
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 object-contain",
                          option.invertDark && "dark:invert",
                        )}
                      />
                    </span>
                  )}
                  {option.ratio && (
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center",
                        tray
                          ? selected ? "text-heading" : "text-subtle"
                          : selected
                            ? "text-primary"
                            : "text-subtle",
                      )}
                    >
                      <RatioIcon ratio={option.ratio} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block whitespace-nowrap">
                      {option.label}
                    </span>
                    {option.description && (
                      <span
                        className={cn(
                          "block truncate text-xs font-normal",
                          tray
                            ? "text-subtle"
                            : selected
                              ? "text-blue-500/70 dark:text-blue-400/60"
                              : "text-subtle",
                        )}
                      >
                        {option.description}
                      </span>
                    )}
                  </span>
                  {selected && (
                    <Check
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        tray ? "text-[#1a4bff] dark:text-[#7d97ff]" : "text-primary",
                      )}
                    />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
