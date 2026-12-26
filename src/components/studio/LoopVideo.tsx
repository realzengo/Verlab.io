"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** A clip that plays while it is on screen. */
export function LoopVideo({ src, poster, className }: { src: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // No clip: the picture itself, drifting slowly.
  if (!src) {
    return (
      <span aria-hidden className={cn("block h-full w-full overflow-hidden", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static art */}
        <img src={poster} alt="" loading="lazy" className="vs-scene h-full w-full object-cover" />
      </span>
    );
  }
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" disablePictureInPicture aria-hidden tabIndex={-1} className={cn("h-full w-full object-cover", className)} />;
}
