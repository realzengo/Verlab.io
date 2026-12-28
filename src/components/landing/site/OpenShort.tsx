"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Pause } from "lucide-react";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { APP_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { SiteTitle } from "./Reveal";

// The first line of the narration, measured from its sound.
const VOICE = [72, 90, 17, 88, 55, 55, 65, 98, 82, 24, 29, 96, 89, 44, 50, 100, 61, 31, 100, 37, 35, 34, 27, 22, 40, 57, 18, 90];

// The layers of one real short, the finished film on top. When it is open only
// the lower half of a layer shows, so that is where each one says what it is.
const LAYERS: { name: string; text: string; href: string; plate: ReactNode }[] = [
  {
    name: "Video",
    text: "Cut, captioned, ready to post",
    href: `${APP_URL}/video-generator`,
    plate: <LoopVideo src="/videos/stack/blackbeard.mp4" poster="/videos/stack/blackbeard.jpg" />,
  },
  {
    name: "Pictures",
    text: "Every scene, drawn in one style",
    href: `${APP_URL}/image-generator`,
    plate: (
      <span className="st-open-pictures grid h-full grid-cols-2 grid-rows-2">
        {[0, 2, 1, 3].map((i) => (
          <span key={i} className="relative overflow-hidden">
            <Image src={`/images/stack/scene-${i}.jpg`} alt="" fill sizes="220px" quality={90} className="object-cover" />
          </span>
        ))}
      </span>
    ),
  },
  {
    name: "Voiceover",
    text: "A narrator, or your own voice",
    href: `${APP_URL}/voiceover-generator`,
    plate: (
      <span className="st-open-voice flex h-full flex-col justify-end">
        <span className="st-open-wave flex items-center justify-between">
          {VOICE.map((height, i) => (
            <span key={i} className={cn("st-open-bar rounded-full bg-white", i > 16 && "opacity-45")} style={{ height: `${height}%`, animationDelay: `${(i % 7) * -0.23}s` }} />
          ))}
        </span>
        <span className="st-open-player flex items-center">
          <span className="st-open-play flex items-center justify-center rounded-full bg-white text-[#1470e6]">
            <Pause className="h-[46%] w-[46%] fill-current" strokeWidth={0} />
          </span>
          <span>
            <span className="block font-semibold text-white">Voiceover</span>
            <span className="block font-medium tabular-nums text-white/75">0:02 / 0:27</span>
          </span>
        </span>
      </span>
    ),
  },
  {
    name: "Script",
    text: "Hook, story and payoff",
    href: `${APP_URL}/scripts`,
    plate: (
      <span className="st-open-script flex h-full flex-col justify-end font-semibold text-[#0a1226]">
        <span className="st-open-tag w-fit rounded-full bg-[#1470e6] text-white">Hook</span>
        <span>
          Blackbeard took an entire <mark>city hostage</mark> just for medicine.
        </span>
      </span>
    ),
  },
  {
    name: "Niche",
    text: "A topic people already watch",
    href: `${APP_URL}/niches`,
    // Counted in Verlab's own library on 27 December 2026.
    plate: (
      <span className="st-open-niche flex h-full flex-col justify-end text-white">
        <svg viewBox="0 0 100 178" fill="none" className="absolute inset-0 h-full w-full">
          <path d="M0 128 C 26 124, 40 116, 56 96 S 84 52, 100 46 V178 H0 Z" fill="url(#st-open-rise)" />
          <path d="M0 128 C 26 124, 40 116, 56 96 S 84 52, 100 46" stroke="#5cb0ff" strokeWidth="1.8" />
          <defs>
            <linearGradient id="st-open-rise" x1="0" y1="46" x2="0" y2="178" gradientUnits="userSpaceOnUse">
              <stop stopColor="#2a86ff" stopOpacity="0.75" />
              <stop offset="1" stopColor="#0b3fae" stopOpacity="0.15" />
            </linearGradient>
          </defs>
        </svg>
        <span className="st-open-figure relative font-semibold leading-none">1.2B</span>
        <span className="st-open-small relative font-medium text-white/80">views on history</span>
      </span>
    ),
  },
];

const ease = (x: number) => x * x * (3 - 2 * x);

/** One finished short that comes apart as the page moves: it lies down, and the
 * layers it was made of lift off each other, each named after its tool. */
export function OpenShort() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });

  useMotionValueEvent(smooth, "change", (at) => {
    if (still) return;
    // Upright for a moment, open by three quarters, then it rests.
    stage.current?.style.setProperty("--open", ease(Math.min(1, Math.max(0, (at - 0.06) / 0.66))).toFixed(4));
  });

  return (
    <section ref={track} id="solutions" className="st-open relative scroll-mt-0 motion-safe:h-[230svh]">
      <div className="st-open-view sticky top-0 flex h-[100svh] min-h-[560px] flex-col overflow-x-clip pt-[84px] sm:pt-[104px]">
        <SiteTitle text="Research, script, voice, pictures and video, all in one account.">Open up a finished short</SiteTitle>
        <div ref={stage} className="st-open-stage relative mx-auto w-full max-w-[1180px] flex-1" style={{ "--open": still ? 1 : 0 } as CSSProperties}>
          <span aria-hidden className="st-open-glow absolute" />
          <div aria-hidden className="st-open-pile absolute">
            {LAYERS.map((layer, i) => (
              <div key={layer.name} className="st-open-plate" style={{ "--lift": 2 - i, "--turn": i } as CSSProperties}>
                {layer.plate}
              </div>
            )).reverse()}
          </div>
          {LAYERS.map((layer, i) => (
            <Link
              key={layer.name}
              href={layer.href}
              data-side={i % 2 ? "right" : "left"}
              className="st-open-label group absolute flex items-center outline-none"
              style={{ "--lift": 2 - i, "--turn": i } as CSSProperties}
            >
              <span className={cn("rounded-[14px] outline-none group-focus-visible:ring-2 group-focus-visible:ring-primary")}>
                <span className="flex items-center gap-1 text-[15px] font-semibold tracking-[-0.02em] text-heading sm:text-[22px] sm:tracking-[-0.03em]">
                  {layer.name}
                  <ArrowUpRight className="h-4 w-4 text-[#1470e6] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:h-5 sm:w-5" />
                </span>
                <span className="mt-0.5 hidden text-[15px] leading-[21px] text-body lg:block">{layer.text}</span>
              </span>
              <span aria-hidden className="st-open-line" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
