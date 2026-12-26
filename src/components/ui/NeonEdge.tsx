import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

// A thin line of light travelling round a rounded frame at one steady speed.
// Many faint strokes of growing length share one centre, so they add up to a
// bright middle that melts away the same at both ends. The rest of the edge
// stays a hairline.

const STROKES = Array.from({ length: 30 }, (_, i) =>
  // Rounded, so the server and the browser print the same number.
  Number((1 + 33 * ((i + 1) / 30) ** 1.25).toFixed(2))
);

/** Fills its positioned parent; set the corner with `[--edge-r:24px]`. */
export function NeonEdge({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={cn("vs-edge-run pointer-events-none absolute inset-0 h-full w-full overflow-visible", className)}>
      <rect pathLength={100} className="vs-edge-base" />
      {STROKES.map((length) => (
        <rect key={length} pathLength={100} className="vs-edge-light" strokeDasharray={`${length} ${(100 - length).toFixed(2)}`} style={{ "--half": length / 2 } as CSSProperties} />
      ))}
    </svg>
  );
}
