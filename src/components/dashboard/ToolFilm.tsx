"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { cn } from "@/lib/utils";

export type ToolFilmName = "video" | "clipping" | "bend" | "image" | "script" | "transcript" | "voice" | "niches" | "mcp";

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** The page's theme, or null on the server and during the first paint. */
export function useIsDark(): boolean | null {
  return useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.classList.contains("dark"),
    () => null
  );
}

/**
 * A tool's cover: its own short film, rendered to public/videos/films/<name>.mp4.
 * Every film is set on white, so a hairline keeps the card's edge on a white page.
 * The tool's wordmark is part of the film. `still` shows the film's first frame only,
 * `first` puts that frame in the HTML (for the top of a page).
 */
export function ToolFilm({ name, still, first, className }: { name: ToolFilmName; className?: string; still?: boolean; first?: boolean }) {
  const file = `/videos/films/${name}`;
  return (
    <span className="absolute inset-0 block overflow-hidden rounded-[inherit] bg-white after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgba(10,11,13,0.09)] after:content-['']">
      {still ? (
        <Image src={`${file}.jpg`} alt="" fill sizes="320px" className={cn("object-cover", className)} />
      ) : (
        <LoopVideo src={`${file}.mp4`} poster={`${file}.jpg`} first={first} className={cn("absolute inset-0", className)} />
      )}
    </span>
  );
}
