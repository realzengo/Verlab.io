import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "neutral" | "success" | "warning" | "danger" | "new";

const VARIANT_CLASSES: Record<Variant, string> = {
  default: "bg-accent text-primary shadow-[inset_0_0_0_0.5px_var(--color-accent-line)]",
  neutral: "bg-black/[0.05] text-body dark:bg-white/[0.08]",
  success: "bg-success-tint text-success border border-success/20",
  warning: "bg-warning-tint text-warning border border-warning/20",
  danger: "bg-danger-tint text-danger border border-danger/20",
  new: "bg-btn-primary text-white",
};

export function Badge({
  variant = "default",
  children,
  className,
}: {
  variant?: Variant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      data-badge={variant}
      className={cn(
        "inline-flex items-center gap-1 h-[22px] rounded-md px-2 text-[11px] font-semibold",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
