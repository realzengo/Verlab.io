"use client";

import { type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ToolFilm, type ToolFilmName } from "@/components/dashboard/ToolFilm";
import { BendScene, ExtractScene, FindScene } from "./StepScenes";
import { cn } from "@/lib/utils";

// The landing page's own sections. Solid white, real footage, big type.

const EASE = [0.22, 1, 0.36, 1] as const;
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4";

/** Rises into place the first time it is seen. */
function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion();
  return (
    <motion.div initial={still ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -80px" }} transition={{ duration: 0.7, delay, ease: EASE }} className={className}>
      {children}
    </motion.div>
  );
}

export function BigTitle({ children, text, action }: { children: ReactNode; text?: string; action?: ReactNode }) {
  return (
    <Reveal className="mx-auto mb-10 flex max-w-[1080px] flex-col items-center text-center sm:mb-14">
      <h2 className="vs-title text-balance text-[clamp(34px,5.4vw,76px)] leading-[0.94] text-heading">{children}</h2>
      {text && <p className="mt-5 max-w-[560px] text-balance text-base leading-7 text-subtle sm:text-lg">{text}</p>}
      {action && <div className="mt-7">{action}</div>}
    </Reveal>
  );
}

// ---------------------------------------------------------------------------
// Everything you need
// ---------------------------------------------------------------------------

const TOOLS: { name: string; text: string; href: string; film: ToolFilmName; wide?: boolean }[] = [
  { name: "Niche Finder", text: "Spot the niche before it gets crowded.", href: "/niches", film: "niches", wide: true },
  { name: "Image Generator", text: "Covers and thumbnails that stop the scroll.", href: "/image-generator", film: "image", wide: true },
  { name: "Scriptwriter", text: "Hook, story, payoff, written for you.", href: "/scripts", film: "script" },
  { name: "Voiceover", text: "A natural voice for every line.", href: "/voiceover-generator", film: "voice" },
  { name: "Transcript Extractor", text: "Every word of any short, with timestamps.", href: "/transcripts", film: "transcript" },
];

export function EverythingSection({ base }: { base: string }) {
  return (
    <section id="tools" className="scroll-mt-24">
      <BigTitle
        action={
          <Link href="/pricing" className={cn("vs-btn-glass h-11 rounded-xl px-6 text-[15px]", FOCUS)}>
            See Plans
          </Link>
        }
      >
        Verlab has <span className="text-primary">everything</span> you need to go viral.
      </BigTitle>
      <div className="grid gap-x-4 gap-y-9 sm:grid-cols-2 lg:grid-cols-6 lg:gap-x-5">
        {TOOLS.map((tool, i) => (
          <Reveal key={tool.href} delay={(tool.wide ? i : i - 2) * 0.08} className={tool.wide ? "lg:col-span-3" : "lg:col-span-2"}>
            <Link href={`${base}${tool.href}`} className={cn("group block rounded-[24px]", FOCUS)}>
              <span className="relative block aspect-video overflow-hidden rounded-[24px]">
                <ToolFilm name={tool.film} />
              </span>
              <span className="mt-4 flex items-center justify-between gap-4 px-1">
                <span>
                  <span className="vs-title block text-[19px] leading-6 text-heading">{tool.name}</span>
                  <span className="mt-1 block text-[15px] leading-[22px] text-subtle">{tool.text}</span>
                </span>
                <span className="vs-edge flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-heading transition-transform duration-300 group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Three steps
// ---------------------------------------------------------------------------

// Each step is a coded 3D film: public/videos/films/<film>.mp4
const STEPS = [
  { title: "Find a Viral Niche", text: "Start with a proven video that already has millions of views.", Scene: FindScene },
  { title: "Extract the Formula", text: "Our AI extracts the template, hook and pattern kept, topic stripped out.", Scene: ExtractScene },
  { title: "Bend & Dominate", text: "Keep the psychology, swap the topic, and generate your non-competitive script.", Scene: BendScene },
];

export function StepsSection() {
  return (
    <section>
      <BigTitle
        action={
          <Link href="/pricing" className={cn("vs-btn h-12 px-8 text-base", FOCUS)}>
            Get Started
          </Link>
        }
      >
        Go viral in <span className="text-primary">3 simple steps</span>
      </BigTitle>
      <ol className="grid gap-x-5 gap-y-10 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <Reveal delay={i * 0.1}>
              <step.Scene />
              <div className="mt-5 flex gap-4 px-1">
                <span className="vs-title text-[44px] leading-[0.86] text-primary">{i + 1}</span>
                <div>
                  <h3 className="text-[22px] font-semibold leading-7 tracking-[-0.035em] text-heading">{step.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-6 text-subtle">{step.text}</p>
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Creators
// ---------------------------------------------------------------------------

// Every number comes from the quote under it.
const QUOTES: { name: string; image: string; stat: ReactNode; label: string; quote: string }[] = [
  {
    name: "Jonathan",
    image: "02",
    stat: (
      <>
        3 <span className="sr-only">to</span>
        <svg aria-hidden viewBox="0 0 44 24" fill="none" stroke="#1b7aeb" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className="mr-2 inline-block h-[0.52em] w-auto align-[0.08em]">
          <path d="M2 12h39M31.5 3l9.5 9-9.5 9" />
        </svg>
        1
      </>
    ),
    label: "tools for the whole team",
    quote: "Niche Bending and the MCP alone replaced three tools we were paying for across the team.",
  },
  { name: "Marcus", image: "05", stat: "5 niches", label: "run by one person", quote: "I run five niches solo now. Verlab's SOPs mean I'm never staring at a blank timeline." },
  { name: "Zex2d", image: "07", stat: "1 week", label: "to pay for itself", quote: "The pacing and hook data alone paid for the subscription in the first week." },
];

export function CreatorsSection() {
  return (
    <section>
      <BigTitle>
        Verlab has generated <span className="text-primary">millions of views</span> for thousands of creators.
      </BigTitle>
      <div className="grid gap-5 md:grid-cols-3">
        {QUOTES.map((item, i) => (
          <Reveal key={item.name} delay={i * 0.08} className="flex">
            <figure className="vs-step-card flex aspect-auto! w-full flex-col p-3 lg:p-4">
              {/* One set of contour lines runs on through the three cards. */}
              <svg aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[240px] w-full" viewBox={`${i * 440} 0 440 240`} preserveAspectRatio="none" fill="none" stroke="#0b1220" strokeOpacity=".04" strokeWidth="1.5">
                <path vectorEffect="non-scaling-stroke" d="M-20 70C140 10 260 130 440 72S760 10 900 74S1180 120 1340 40" />
                <path vectorEffect="non-scaling-stroke" d="M-20 118C140 58 280 178 460 118S780 60 920 124S1200 168 1340 88" />
                <path vectorEffect="non-scaling-stroke" d="M-20 196C120 246 300 130 480 186S800 246 940 182S1200 130 1340 190" />
              </svg>
              <div className="px-5 pb-8 pt-7 lg:px-6 lg:pb-10 lg:pt-9">
                <p className="vs-lit-text w-fit whitespace-nowrap pb-1 text-[46px] font-semibold leading-none tracking-[-0.05em] lg:text-[60px]">{item.stat}</p>
                <p className="mt-2.5 text-[15px] font-medium leading-5 text-subtle">{item.label}</p>
              </div>
              <div className="vs-step-panel relative flex flex-1 flex-col rounded-[18px] p-5 lg:p-6">
                <blockquote className="text-pretty text-[16px] leading-[26px] tracking-[-0.01em] text-heading lg:text-[17px]">{item.quote}</blockquote>
                <figcaption className="mt-auto flex items-center gap-3 pt-7 text-[14px] font-semibold text-heading">
                  <Image src={`/reviewers/reviewer-${item.image}.jpeg`} alt="" width={80} height={80} className="h-10 w-10 rounded-full object-cover" />
                  {item.name}
                </figcaption>
              </div>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
