"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { LoopVideo } from "@/components/studio/LoopVideo";

/** Verlab's own film, always playing. No frame: it floats on a slow blue
 * light, leaning back at first and standing up as the page moves. */
export function HeroFilm() {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 0.95", "start 0.2"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [16, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0.94, 1]);

  return (
    <div ref={box} className="relative [perspective:1800px]">
      <div aria-hidden className="st-aura absolute inset-x-[-3%] bottom-[-7%] top-[-5%] -z-10">
        <span />
        <span />
        <span />
      </div>
      <motion.div style={{ rotateX, scale }} onContextMenu={(event) => event.preventDefault()} className="st-film relative aspect-[2/3] origin-[50%_0%] overflow-hidden rounded-[24px] bg-white will-change-transform sm:aspect-video sm:rounded-[32px]">
        {/* Two cuts of one film. A hidden clip is never on screen, so it never loads. */}
        <LoopVideo src="/videos/hd/hero-verlab-phone.mp4" poster="/videos/hd/hero-cover-phone.jpg" className="sm:hidden" />
        <LoopVideo src="/videos/hd/hero-verlab.mp4" poster="/videos/hd/hero-cover.jpg" className="hidden sm:block" />
      </motion.div>
    </div>
  );
}
