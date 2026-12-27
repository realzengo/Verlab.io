"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import {
  ArticleIcon,
  BinocularsIcon,
  ChatCircleDotsIcon,
  FilmSlateIcon,
  ImageIcon,
  MagicWandIcon,
  MicrophoneIcon,
  PencilLineIcon,
  RepeatIcon,
  ScissorsIcon,
  TrendUpIcon,
  UserFocusIcon,
  WaveformIcon,
} from "@phosphor-icons/react";

// What the studio does, one tile each, side by side on one circle. A tile runs
// through three neighbouring hues, light to deep; the deepest also casts its shadow.
const TILES: { name: string; hues: [string, string, string]; icon: Icon; line?: boolean }[] = [
  { name: "Trends", hues: ["#a8f06a", "#2fc060", "#067a52"], icon: TrendUpIcon, line: true },
  { name: "Creator Analysis", hues: ["#6ff0dc", "#12aab4", "#075a86"], icon: UserFocusIcon, line: true },
  { name: "Niche Finder", hues: ["#ffe45c", "#ffb011", "#f06a00"], icon: BinocularsIcon },
  { name: "Script Bending", hues: ["#8fdcff", "#3c8dff", "#2b3ff0"], icon: MagicWandIcon },
  { name: "Scriptwriter", hues: ["#ffc46b", "#ff7a2b", "#dc2f12"], icon: PencilLineIcon },
  { name: "Clipping", hues: ["#7d8598", "#2b303c", "#07080c"], icon: ScissorsIcon },
  { name: "Video Generator", hues: ["#66c6ff", "#1f7df0", "#0a3cc4"], icon: FilmSlateIcon },
  { name: "Voiceover", hues: ["#ffa3cf", "#f5358f", "#a80a8c"], icon: MicrophoneIcon },
  { name: "Transcript Extractor", hues: ["#8ff5ee", "#1cbfdc", "#0a72c8"], icon: ArticleIcon },
  { name: "Image Generator", hues: ["#d59bff", "#8b3df5", "#4a10b8"], icon: ImageIcon },
  { name: "Niche Bending", hues: ["#ff9a86", "#f5344a", "#ab0a4a"], icon: RepeatIcon, line: true },
  { name: "Voice Cloning", hues: ["#8cf2bb", "#17b27e", "#056058"], icon: WaveformIcon, line: true },
  { name: "AI Chat", hues: ["#a9b4ff", "#5b5cf5", "#3417b8"], icon: ChatCircleDotsIcon },
];
const STEP = 4.3; // degrees between two tiles

/** The arc of tools over a field of dots. Everything is still until the
 * pointer comes: the dots around it turn blue, and the tile under it grows
 * and says its name. */
export function ToolArc({ children }: { children: ReactNode }) {
  const middle = (TILES.length - 1) / 2;
  return (
    <section
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const area = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--px", `${event.clientX - area.left}px`);
        event.currentTarget.style.setProperty("--py", `${event.clientY - area.top}px`);
      }}
      className="st-call relative overflow-hidden pb-16 pt-8 sm:pb-32 sm:pt-20"
    >
      <div aria-hidden className="st-dots absolute inset-0" />
      <div aria-hidden className="st-dots-near absolute inset-0" />
      {/* The marks: white, a little cooler at the foot */}
      <svg aria-hidden className="absolute h-0 w-0">
        <linearGradient id="st-tile-ink" x1="0" y1="0" x2="0" y2="256" gradientUnits="userSpaceOnUse">
          <stop offset="0.25" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.74" />
        </linearGradient>
      </svg>
      <div className="relative">
        <ul aria-hidden className="st-arc relative mx-auto">
          {TILES.map((tile, i) => (
            <li key={tile.name} className="absolute left-1/2 top-0" style={{ "--at": `${(i - middle) * STEP}deg` } as CSSProperties}>
              <span className="st-tile flex items-center justify-center" style={{ "--a": tile.hues[0], "--b": tile.hues[1], "--c": tile.hues[2] } as CSSProperties}>
                <tile.icon weight={tile.line ? "bold" : "fill"} fill="url(#st-tile-ink)" className="relative h-[54%] w-[54%]" />
              </span>
              <span className="st-tile-name">{tile.name}</span>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </section>
  );
}
