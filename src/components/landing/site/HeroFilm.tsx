"use client";

import { useRef, type MouseEvent } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { LoopVideo } from "@/components/studio/LoopVideo";

const keep = (event: MouseEvent) => event.preventDefault();

/** Verlab's own film, always playing. On a phone it is the screen of a phone
 * standing on a blue stage: flat colour, nothing blurred, nothing to redraw.
 * From `sm` it floats on a slow blue light and stands up as the page moves. */
export function HeroFilm() {
  return (
    <>
      {/* The film's first picture, for this screen only: it is the largest thing the page opens on. */}
      <link rel="preload" as="image" href="/videos/hd/hero-cover-phone.webp" media="(max-width: 639px)" fetchPriority="high" />
      <link rel="preload" as="image" href="/videos/hd/hero-cover.webp" media="(min-width: 640px)" fetchPriority="high" />
      <div className="st-stage -mx-4 sm:hidden">
        <div onContextMenu={keep} className="st-phone">
          <span aria-hidden className="st-phone-island" />
          <span className="st-phone-screen block aspect-[2/3]">
            <LoopVideo src="/videos/hd/hero-verlab-phone-2.mp4" />
          </span>
        </div>
      </div>
      <WideFilm />
    </>
  );
}

function WideFilm() {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 0.95", "start 0.2"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [16, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0.94, 1]);

  return (
    <div ref={box} className="relative hidden [perspective:1800px] sm:block">
      <div aria-hidden className="st-aura absolute inset-x-[-3%] bottom-[-7%] top-[-5%] -z-10">
        <span />
        <span />
        <span />
      </div>
      <motion.div style={{ rotateX, scale }} onContextMenu={keep} className="st-film relative aspect-video origin-[50%_0%] overflow-hidden rounded-[32px] will-change-transform">
        <LoopVideo src="/videos/hd/hero-verlab-2.mp4" />
      </motion.div>
    </div>
  );
}
