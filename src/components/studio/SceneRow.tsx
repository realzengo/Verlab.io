import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Five upright pictures standing in a straight row under a tool's composer.
// They breathe slowly; the one under the pointer comes forward.

const SCENES = ["astronaut", "barrel", "dancer", "fisherman", "rider", "surfer"] as const;

export type SceneName = (typeof SCENES)[number];

export interface SceneCard {
  scene: SceneName;
  /** Small tag in the top corner. */
  tag?: ReactNode;
  /** Words over the foot of the picture. */
  line?: ReactNode;
}

export function SceneRow({ cards, className }: { cards: SceneCard[]; className?: string }) {
  return (
    <ul aria-hidden className={cn("flex w-full snap-x gap-3 overflow-x-auto [scrollbar-width:none] lg:gap-4", className)}>
      {cards.map((card, i) => (
        <li key={card.scene} className="group/scene relative aspect-[9/16] w-[44%] shrink-0 snap-start overflow-hidden rounded-[18px] bg-(--vs-cover) sm:w-[28%] lg:w-auto lg:min-w-0 lg:flex-1">
          <Image
            src={`/images/scenes/${card.scene}.jpg`}
            alt=""
            fill
            sizes="(min-width: 1024px) 240px, 44vw"
            className="vs-scene object-cover"
            style={{ animationDelay: `${i * -4.5}s` }}
          />
          <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.28),transparent_26%,transparent_52%,rgba(0,0,0,0.78))]" />
          {card.tag && <span className="absolute left-3 top-3 flex h-7 items-center gap-1.5 rounded-[8px] bg-black/55 px-2.5 text-xs font-semibold tabular-nums text-white">{card.tag}</span>}
          {card.line && <span className="absolute inset-x-3.5 bottom-3.5 text-left text-[15px] font-semibold leading-[1.25] tracking-[-0.01em] text-white">{card.line}</span>}
          <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] transition-shadow duration-300 group-hover/scene:shadow-[inset_0_0_0_2px_#1a4bff]" />
        </li>
      ))}
    </ul>
  );
}
