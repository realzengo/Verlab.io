import Image from "next/image";
import type { NicheBendAngle } from "@/lib/types";
import { cn } from "@/lib/utils";

const ART: Record<NicheBendAngle, string> = {
  Ranking: "/images/bend/ranking.webp",
  Timeline: "/images/bend/timeline.webp",
  Conflict: "/images/bend/conflict.webp",
};

/** What kind of story the bend tells, as one object: a podium, a stopwatch, two
 * arrows meeting. Rendered by scripts/bend-angles.py; stands on a `.bend-stage`. */
export function BendArt({ angle, className }: { angle: NicheBendAngle; className?: string }) {
  return <Image src={ART[angle] ?? ART.Ranking} alt="" width={960} height={672} sizes="320px" draggable={false} className={cn("bend-art pointer-events-none w-auto max-w-full select-none object-contain", className)} />;
}
