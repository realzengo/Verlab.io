"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import { NeonEdge } from "@/components/ui/NeonEdge";
import { cn } from "@/lib/utils";

function Star() {
  return (
    <svg aria-hidden viewBox="0.49 0 19.02 18.09" className="h-[15px] w-[16px]">
      <polygon points="10,0 12.25,6.91 19.51,6.91 13.63,11.18 15.88,18.09 10,13.82 4.12,18.09 6.37,11.18 0.49,6.91 7.75,6.91" fill="#f5b301" />
    </svg>
  );
}

/** One line of the hero coming up into place. Plain CSS, so the words never wait for the script. */
function Rise({ delay, className, children }: { delay: number; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("vs-rise", className)} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

/** Black words on plain white, the brand blue on one line, the button and the
 * light round the film. The film lies back, and stands up to meet the reader as the page moves. */
export function Hero() {
  const film = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: film, offset: ["start 0.92", "start 0.18"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [26, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0.9, 1]);

  return (
    <section className="relative isolate bg-white px-4 pb-10 sm:px-8 sm:pb-16">
      <div className="mx-auto flex max-w-6xl flex-col items-center pt-[124px] text-center sm:pt-[152px]" style={{ fontFamily: '"Inter", -apple-system, system-ui, sans-serif' }}>
        <Rise delay={0} className="flex items-center gap-3 text-[14px] font-medium text-heading">
          <span className="flex gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} />
            ))}
          </span>
          100k+ users worldwide
        </Rise>

        <h1 className="mt-6 text-[clamp(27px,8.4vw,44px)] font-semibold leading-[1.02] tracking-[-0.05em] text-heading sm:text-[66px] sm:leading-[0.98] lg:text-[92px]">
          <Rise delay={0.08} className="whitespace-nowrap">
            Build a Non-Competitive
          </Rise>
          <Rise delay={0.16} className="vs-lit-text pb-[0.14em]">
            Faceless Page
          </Rise>
        </h1>

        <Rise delay={0.24}>
          <p className="mt-3 text-[16px] leading-[1.5] text-body sm:hidden">Everything you need to grow and profit.</p>
          <p className="mt-4 hidden max-w-[480px] text-balance text-[20px] leading-[1.5] text-body sm:block">Everything you need to make money with social media, all in one place.</p>
        </Rise>

        <Rise delay={0.32} className="mt-8 sm:mt-10">
          <Link href="/pricing" className="vs-btn h-14 rounded-2xl! px-9 text-[17px] sm:h-[62px] sm:px-11 sm:text-[19px]">
            Get Started
          </Link>
        </Rise>
      </div>

      <div ref={film} className="mx-auto mt-12 max-w-[1240px] [perspective:1600px] sm:mt-16">
        <div className="vs-rise [--rise:90px] [transform-style:preserve-3d]" style={{ animationDelay: "0.4s" }}>
          <motion.div style={{ rotateX, scale }} className="relative origin-[50%_0%] rounded-[16px] shadow-[0_60px_100px_-50px_rgba(12,18,32,0.35)] will-change-transform sm:rounded-[24px]">
            <video
              src="/videos/hd/hero-verlab.mp4"
              poster="/videos/hd/hero-verlab.jpg"
              autoPlay
              loop
              muted
              playsInline
              controlsList="nodownload noremoteplayback"
              disablePictureInPicture
              onContextMenu={(event) => event.preventDefault()}
              className="block aspect-video w-full rounded-[inherit] bg-white"
            />
            <NeonEdge className="[--edge-r:16px] sm:[--edge-r:24px]" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
