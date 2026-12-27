"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useInView, useReducedMotion } from "framer-motion";
import { ChevronRight, Pause, Play } from "lucide-react";
import { APP_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { DotWaves } from "./DotWaves";
import { TOOL_PANELS, type ToolPanelName } from "./ToolPanels";

type Stop = { name: string; text: string; href: string; panel: ToolPanelName };

const TABS: { label: string; stops: Stop[] }[] = [
  {
    label: "Find",
    stops: [
      { name: "Niche Finder", text: "See the faceless niches breaking out on TikTok and YouTube.", href: `${APP_URL}/niches`, panel: "niches" },
      { name: "Niche Bending", text: "Keep the format that works and move it to a new topic.", href: `${APP_URL}/bend`, panel: "bend" },
      { name: "Transcript Extractor", text: "Read every word of a video, with timestamps.", href: `${APP_URL}/transcripts`, panel: "transcript" },
    ],
  },
  {
    label: "Create",
    stops: [
      { name: "Video Generator", text: "Turn an idea or a picture into a finished shot.", href: `${APP_URL}/video-generator`, panel: "video" },
      { name: "Image Generator", text: "Make covers, scenes and thumbnails from a sentence.", href: `${APP_URL}/image-generator`, panel: "image" },
      { name: "Clipping", text: "Cut one long video into a week of shorts.", href: `${APP_URL}/clipping`, panel: "clipping" },
    ],
  },
  {
    label: "Write and speak",
    stops: [
      { name: "Scriptwriter", text: "Get the hook, the story and the payoff written for you.", href: `${APP_URL}/scripts`, panel: "script" },
      { name: "Voiceover", text: "Give every line a natural voice, or clone your own.", href: `${APP_URL}/voiceover-generator`, panel: "voice" },
      { name: "AI chat", text: "Run the whole studio from Claude or ChatGPT.", href: "/mcp", panel: "chat" },
    ],
  },
];

/** The tour of the tools: three tabs, three screens each, moving on by itself. */
export function SolutionsTour() {
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { amount: 0.35 });
  const still = useReducedMotion();
  const [{ tab, stop }, setAt] = useState({ tab: 0, stop: 0 });
  const [paused, setPaused] = useState(false);
  const running = inView && !paused && !still;
  const { stops } = TABS[tab];
  const Panel = TOOL_PANELS[stops[stop].panel];

  const next = () =>
    setAt((at) => (at.stop < TABS[at.tab].stops.length - 1 ? { ...at, stop: at.stop + 1 } : { tab: (at.tab + 1) % TABS.length, stop: 0 }));

  return (
    <div ref={stage} className="mx-auto max-w-[1680px] px-3 sm:px-6">
      <div className="st-dark relative isolate overflow-hidden rounded-[24px] px-2.5 pt-2.5 sm:rounded-[32px] sm:px-8 sm:pt-4">
        <DotWaves className="absolute inset-0 -z-10 h-full w-full" />
        <div role="group" aria-label="Choose what to see" className="mx-auto flex w-full gap-1 rounded-[14px] bg-[#030a1c] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] sm:w-fit sm:rounded-[16px] sm:p-1.5">
          {TABS.map((item, i) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={i === tab}
              onClick={() => setAt({ tab: i, stop: 0 })}
              className={cn(
                "h-10 flex-auto rounded-[11px] px-3 text-[14px] font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#6db6ff] sm:h-11 sm:px-7 sm:text-[16px]",
                i === tab ? "bg-white text-[#0a0b0d]" : "text-white/75 hover:text-white",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="relative mx-auto mt-2.5 h-[440px] max-w-[1170px] overflow-hidden rounded-t-[16px] bg-white sm:mt-4 sm:h-[486px] sm:rounded-t-[22px]">
          <div key={stops[stop].panel} aria-hidden className="st-panel-in h-full">
            <Panel />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-label={paused ? "Play the tour" : "Pause the tour"}
          className="st-ghost absolute right-4 top-4 hidden h-11 w-11 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-[#6db6ff] sm:right-5 sm:top-4 sm:flex"
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-4 grid gap-2 px-1 sm:mt-5 md:grid-cols-3 md:gap-8">
        {stops.map((item, i) => {
          const on = i === stop;
          return (
            <div key={item.name} className={cn("relative pt-4", !on && "hidden md:block")}>
              <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 overflow-hidden rounded-full bg-[#dfe5ee]">
                {on && (
                  <span
                    key={`${tab}-${stop}`}
                    onAnimationEnd={next}
                    className="st-progress block h-full bg-[#1f7df0]"
                    style={{ animationPlayState: running ? "running" : "paused" }}
                  />
                )}
              </span>
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setAt({ tab, stop: i })}
                  aria-pressed={on}
                  className={cn("rounded text-left text-[16px] font-semibold sm:text-[18px] tracking-[-0.02em] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary", on ? "text-heading" : "text-subtle hover:text-heading")}
                >
                  {item.name}
                </button>
                {on && (
                  <Link href={item.href} className="flex shrink-0 items-center gap-1 rounded text-[14px] font-medium text-[#0b5ed6] sm:text-[15px] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary">
                    Open <span className="sr-only">{item.name}</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
              <p className={cn("mt-1 max-w-[360px] text-[14px] leading-[21px] sm:mt-1.5 sm:text-[15px] sm:leading-6", on ? "text-body" : "text-subtle")}>{item.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
