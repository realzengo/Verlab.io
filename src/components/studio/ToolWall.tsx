"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LiquidTools } from "@/components/studio/LiquidTools";
import type { PinShape } from "@/components/studio/PinWall";
import { SectionTitle } from "@/components/studio/sections";
import { cn } from "@/lib/utils";

const TOOLS: { name: string; text: string; href: string; shape: PinShape }[] = [
  { name: "Video Generator", text: "Any scene you can describe", href: "/video-generator", shape: "video" },
  { name: "Image Generator", text: "Covers that stop the scroll", href: "/image-generator", shape: "image" },
  { name: "Clipping", text: "One long video, a week of clips", href: "/clipping", shape: "clips" },
  { name: "Niche Bending", text: "A winning format, in a new niche", href: "/bend", shape: "bend" },
  { name: "Niche Finder", text: "Spot it before it gets crowded", href: "/niches", shape: "niches" },
  { name: "Scriptwriter", text: "Hook, story, payoff, done", href: "/scripts", shape: "script" },
  { name: "Voiceover", text: "A natural voice for every line", href: "/voiceover-generator", shape: "voice" },
  { name: "Transcripts", text: "Every word, with timestamps", href: "/transcripts", shape: "words" },
];
const SHAPES = TOOLS.map((tool) => tool.shape);
const STEP_MS = 3800;

// Beside the list on a wide panel, above it on a narrow one.
const stage = (width: number, height: number) =>
  width >= 900 ? { x: width * 0.735, y: height / 2, room: Math.min(height * 0.98, width * 0.46) } : { x: width / 2, y: 152, room: Math.min(290, width * 0.86) };

/** Every tool by name beside one piece of liquid metal. It melts into the tool
 * that is pointed at; left alone, it goes through them by itself. */
export function ToolWall() {
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (busy || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % TOOLS.length), STEP_MS);
    return () => clearTimeout(timer);
  }, [active, busy]);

  return (
    <section>
      <SectionTitle
        action={
          <Link href="/tools" className="vs-btn-glass h-10 shrink-0 rounded-xl px-4 text-sm sm:px-5">
            <span>
              View all<span className="max-sm:sr-only"> tools</span>
            </span>
          </Link>
        }
      >
        Browse our tools
      </SectionTitle>
      <div className="relative isolate overflow-hidden rounded-[24px] bg-[#03124f] pt-[300px] lg:pt-0">
        <LiquidTools shapes={SHAPES} active={active} stage={stage} />
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,rgba(1,7,38,0.94)_48%)] lg:bg-[linear-gradient(90deg,rgba(1,7,38,0.95)_14%,rgba(1,9,48,0.74)_34%,transparent_56%)]" />
        <span aria-hidden className="vs-inset-lit" />
        <ul
          className="relative flex flex-col px-5 pb-6 sm:px-8 lg:w-[54%] lg:px-10 lg:py-9"
          onPointerEnter={() => setBusy(true)}
          onPointerLeave={() => setBusy(false)}
          onFocus={() => setBusy(true)}
          onBlur={() => setBusy(false)}
        >
          {TOOLS.map((tool, i) => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className="group flex items-center gap-4 rounded-[12px] py-[7px] outline-none focus-visible:ring-2 focus-visible:ring-white lg:py-[9px]"
              >
                <span className={cn("vs-title shrink-0 text-[27px] leading-none transition-[color,transform] duration-300 ease-out sm:text-[34px] xl:text-[42px]", i === active ? "translate-x-1 text-white" : "text-white/38")}>{tool.name}</span>
                <span className={cn("hidden min-w-0 items-center gap-3 truncate text-[15px] text-white/80 transition-opacity duration-300 sm:flex", i === active ? "opacity-100" : "opacity-0")}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white text-[#0c0c0c]">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                  <span className="truncate">{tool.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
