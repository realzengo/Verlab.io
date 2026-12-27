import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Neutral placeholder block. `--vs-skel` is translucent, so the same tone
 * reads right on the page and on a grey card, in both themes. Callers set the
 * size and the radius of the thing it stands in for. */
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div style={style} className={cn("vs-skel", className)} />;
}

/** One line of text. It takes the text's full line height (`h-5` unless
 * `line` says otherwise) and draws a thinner bar in the middle of it, so real
 * copy lands on the same baseline. `className` sets the bar's width. */
export function SkeletonLine({ className, line = "h-5" }: { className?: string; line?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center", line)}>
      <Skeleton className={cn("h-3 max-w-full rounded-[6px]", className)} />
    </div>
  );
}
