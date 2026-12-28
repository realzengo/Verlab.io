import type { CSSProperties } from "react";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { cn } from "@/lib/utils";

// Shorts from the owner's own channels, playing. None of them is in the
// "Made with Verlab" wall further down.
const ROWS = [
  ["moth", "no-sleep", "blackbeard", "pool", "rivals", "sniper-eye", "bull", "hostess", "blue-eye"],
  ["soaked", "corporal", "black-coat", "start-line", "sniper", "plague", "hannibal", "police", "blue-tanks"],
];

/** Two rows of playing shorts, leaning back and drifting past each other. */
export function VideoWall({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("st-wall", className)}>
      <div className="st-wall-stage">
        {ROWS.map((row, i) => (
          <div key={i} className={cn("st-marquee st-wall-row", i === 1 && "is-back")} style={{ "--st-time": i === 1 ? "84s" : "70s" } as CSSProperties}>
            {[...row, ...row].map((name, j) => (
              <span key={j} className={cn("st-wall-card", j % row.length > 5 && "max-sm:hidden")}>
                <LoopVideo src={`/videos/wall/${name}.mp4`} poster={`/videos/wall/${name}.jpg`} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
