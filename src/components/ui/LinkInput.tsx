"use client";

import type { FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface LinkInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  placeholder?: string;
  submitLabel?: string;
  icon?: LucideIcon;
  loading?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function LinkInput({
  value,
  onChange,
  onSubmit,
  placeholder = "Paste a link...",
  submitLabel = "Go",
  icon: Icon = Search,
  loading = false,
  className,
  "aria-label": ariaLabel,
}: LinkInputProps) {
  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "group flex w-full flex-col gap-2 rounded-[20px] border border-(--vs-line) bg-(--vs-panel) p-2 shadow-card transition-[border-color,box-shadow] duration-300 ease-out",
        "focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/12",
        "sm:flex-row sm:items-center sm:gap-1.5 sm:rounded-2xl sm:p-1.5",
        className
      )}
    >
      <div className="flex flex-1 items-center gap-2.5 pl-3 sm:pl-3.5">
        <Icon className="h-4 w-4 shrink-0 text-body/70" />
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          className="w-full min-w-0 bg-transparent py-2.5 text-sm tracking-[-0.01em] text-heading placeholder:text-body/60 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="vs-btn group h-10 w-full shrink-0 px-5 text-sm sm:w-auto"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">{submitLabel}</span>
        )}
      </button>
    </form>
  );
}
