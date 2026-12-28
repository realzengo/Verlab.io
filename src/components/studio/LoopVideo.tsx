"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { watchClip } from "./clip-player";

/** A clip that plays while it is on screen. Its picture and its film are only
 * asked for when it comes near (see clip-player). With no `poster`,
 * the picture is the business of the box around it. `first` is for a clip at the
 * top of a page: its light picture is in the HTML, seen before any script runs. */
export function LoopVideo({ src, poster, first, className }: { src: string; poster?: string; first?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && src) return watchClip(ref.current, src, poster);
  }, [src, poster]);
  // No clip: the picture itself, drifting slowly.
  if (!src) {
    return (
      <span aria-hidden className={cn("block h-full w-full overflow-hidden", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static art */}
        <img src={poster} alt="" loading="lazy" className="vs-scene h-full w-full object-cover" />
      </span>
    );
  }
  return <video ref={ref} poster={first ? poster?.replace(/(\.\w+)$/, "-s$1") : undefined} muted loop playsInline preload="none" disablePictureInPicture aria-hidden tabIndex={-1} className={cn("h-full w-full object-cover", className)} />;
}
