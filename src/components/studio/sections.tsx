"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ToolFilm, type ToolFilmName } from "@/components/dashboard/ToolFilm";
import { ClaudeMarkIcon } from "@/components/landing/AssistantIcons";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { PixelScene } from "@/components/studio/PixelScene";
import { cn } from "@/lib/utils";

// The big media sections shared by the app's home and the landing page. Both
// follow `.dark`: black stages in the dark, solid white in the light. `base`
// goes before every link (the landing page links to the app's host).

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-(--app-canvas)";

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <h2 className="vs-title vs-title-fade max-w-[900px] text-balance text-[26px] leading-[1.05] text-heading sm:text-[34px]">{children}</h2>
      {action}
    </div>
  );
}

const COVERS: { title: string; href: string; film: ToolFilmName }[] = [
  { title: "Any idea, a finished video", href: "/video-generator", film: "video" },
  { title: "One long video, a week of clips", href: "/clipping", film: "clipping" },
  { title: "Bend a winning format", href: "/bend", film: "bend" },
];

/** Three covers, edge to edge. On small screens the row scrolls sideways. */
export function CoverRow({ base = "" }: { base?: string }) {
  return (
    <section className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 [scrollbar-width:none] md:-mx-5 md:scroll-px-5 md:px-5 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0">
      {COVERS.map((tool) => (
        <Link key={tool.href} href={`${base}${tool.href}`} className={cn("group block w-[84vw] max-w-[512px] shrink-0 snap-start rounded-[20px] lg:w-auto lg:max-w-none", FOCUS)}>
          <span className="vs-media aspect-video rounded-[20px]!">
            <ToolFilm name={tool.film} className="vs-media-zoom" />
          </span>
          <span className="vs-title mt-3 block truncate text-[15px] leading-5 tracking-[0.1px]! text-heading">{tool.title}</span>
        </Link>
      ))}
    </section>
  );
}

/** The knitted banner. */
export function PixelBanner({ href, cta, title, accent, text, className }: { href: string; cta: string; title: string; accent: string; text: string; className?: string }) {
  return (
    <div className={cn("vs-knit relative isolate flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-[24px] px-6 py-12 text-center", className)}>
      <PixelScene className="-z-10" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(44%_70%_at_50%_46%,var(--app-canvas)_30%,transparent)] opacity-90" />
      <p className="vs-title text-[34px] leading-[0.98] text-heading sm:text-[52px]">
        {title}
        <br />
        <span className="vs-blue-text dark:text-[#7d9dff]!">{accent}</span>
      </p>
      <p className="mt-4 max-w-[360px] text-[15px] leading-[22px] text-body">{text}</p>
      <Link href={href} className={cn("vs-btn mt-6 h-11 rounded-xl px-6 text-[15px]", FOCUS)}>
        {cta}
      </Link>
    </div>
  );
}

// Finished shorts from the owner's own channels, one niche each.
const WALL = ["skeleton", "rain-hero", "farmer", "pirate", "last-day", "cotton-swabs", "earth-core", "no-shadow", "baboon", "lobster", "grimble", "parachute"];

/** A wall of finished videos that sinks into the page, with one button on top. */
export function MadeWithWall({ title, cta, href }: { title: string; cta: string; href: string }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className="relative">
        {/* The wall dissolves into the page, whatever colour the page is. */}
        <div className="vs-fade-out max-h-[820px] overflow-hidden">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {WALL.map((name, i) => (
              <span key={name} className={cn("vs-media block aspect-[9/16]", i % 2 === 1 && "sm:translate-y-8")}>
                <LoopVideo src={`/videos/made/${name}.mp4`} poster={`/videos/made/${name}.jpg`} />
              </span>
            ))}
          </div>
        </div>
        <Link href={href} className={cn("vs-btn-invert absolute bottom-8 left-1/2 h-12 -translate-x-1/2 gap-2 rounded-[14px] px-7 text-[15px]", FOCUS)}>
          {cta} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

/** Verlab inside Claude and ChatGPT: the words, and the chat that made a video. */
export function McpBanner({ href }: { href: string }) {
  return (
    <section className="grid items-center gap-10 overflow-hidden rounded-[32px] bg-(--vs-grey) px-7 pt-12 sm:px-14 lg:grid-cols-[1fr_1.1fr] lg:pt-0">
      <div className="lg:py-16">
        <h2 className="vs-title text-[clamp(34px,4.4vw,62px)] leading-[0.95] text-heading">Create from inside your AI chat</h2>
        <p className="mt-5 max-w-[420px] text-lg leading-7 text-body">Connect Verlab to Claude or ChatGPT, then just ask for the video.</p>
        <Link href={href} className={cn("vs-btn-invert mt-8 h-12 px-7 text-[15px]", FOCUS)}>
          See how it works
        </Link>
      </div>
      <div className="mx-auto w-full max-w-[600px] self-end rounded-t-[28px] bg-(--vs-panel) p-5 pb-0 shadow-[0_0_0_1px_var(--vs-line-soft),0_-10px_60px_-20px_rgba(12,12,12,0.2)] sm:p-7 sm:pb-0 lg:mt-14">
        <p className="flex items-center gap-2 text-sm font-semibold text-heading">
          <ClaudeMarkIcon className="h-5 w-5" /> Claude
        </p>
        <p className="ml-auto mt-5 w-fit max-w-[84%] rounded-[20px] rounded-br-[6px] bg-(--vs-grey) px-4 py-3 text-[15px] leading-6 text-heading">Use Verlab to make a video: an argument at night, tense close-ups, cinematic light.</p>
        <p className="mt-5 flex items-center gap-2 text-[15px] font-medium text-heading">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand icon */}
          <img src="/logos/verlab-app-icon.png" alt="" className="h-6 w-6 object-contain" /> Your video is ready
        </p>
        <span className="relative mt-4 block h-[250px] overflow-hidden rounded-t-[20px] bg-black sm:h-[300px]">
          <LoopVideo src="/videos/video-generator-showcase.mp4" poster="/images/scenes/rider.jpg" className="absolute inset-0 object-[50%_30%]" />
        </span>
      </div>
    </section>
  );
}
