import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Round glass disc: the upload affordance (Clone + Edit video cards). */
export function UploadOrb({ icon: Icon, filled = true, className }: { icon: LucideIcon; filled?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[linear-gradient(180deg,#ffffff,#ececef)] text-heading shadow-[inset_0_0_0_1px_var(--vs-line),0_4px_10px_-4px_rgba(0,0,0,0.25)] dark:bg-[linear-gradient(180deg,#34373d,#1f2125)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08),inset_0_1px_0_rgba(255,255,255,0.12),0_4px_10px_-4px_rgba(0,0,0,0.6)]",
        className
      )}
    >
      {/* Solid glyphs (camera, person) read best filled; an outline one
          like ImagePlus turns into a blob, so it opts out. */}
      <Icon className={cn("h-[45%] w-[45%]", filled && "fill-current")} strokeWidth={filled ? 1.5 : 2} />
    </span>
  );
}
