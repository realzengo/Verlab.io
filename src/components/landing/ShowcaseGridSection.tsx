"use client";

import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  ClippingArt,
  ImageGeneratorArt,
  NicheBendingArt,
  NicheFinderArt,
  ScriptwriterArt,
  TranscriptArt,
  VideoGeneratorArt,
  VoiceoverArt,
} from "@/components/dashboard/ToolArt";

interface ToolCardData {
  title: string;
  description: string;
  /** Coded preview art shared with the app's tool cards (see ToolArt.tsx). */
  art: ReactNode;
}

const ROW_1: ToolCardData[] = [
  {
    title: "Video Transcripts",
    description: "Pull clean, timestamped transcripts from any TikTok, Reels, or Shorts video instantly.",
    art: <TranscriptArt />,
  },
  {
    title: "AI Image Generator",
    description: "Generate scroll-stopping thumbnails and cover images for your videos with AI.",
    art: <ImageGeneratorArt />,
  },
  {
    title: "AI Voice Over",
    description: "Turn scripts into natural-sounding voiceovers with AI voices in seconds.",
    art: <VoiceoverArt />,
  },
];

const ROW_2: ToolCardData[] = [
  {
    title: "AI Clipping",
    description: "Turn a long YouTube video into viral vertical clips with captions, ready to post.",
    art: <ClippingArt />,
  },
  {
    title: "Niche Bend",
    description: "Reverse-engineer a winning channel's format and bend it into a fresh, non-competing niche.",
    art: <NicheBendingArt />,
  },
  {
    title: "Niche Finder",
    description: "Spot trending faceless niches and outlier videos before they get crowded.",
    art: <NicheFinderArt />,
  },
];

const ROW_3: ToolCardData[] = [
  {
    title: "AI Script Writer",
    description: "Create engaging scripts for your videos with AI-powered writing assistance.",
    art: <ScriptwriterArt />,
  },
  {
    title: "AI Video Generator",
    description: "Create, edit, and animate watermark-free AI videos from a text prompt or image.",
    art: <VideoGeneratorArt />,
  },
];

function ToolCard({ title, description, art }: ToolCardData) {
  return (
    <div className="vs-card vs-card-hover group flex h-full flex-col overflow-hidden rounded-[20px]! p-2">
      {/* The art's 400x225 canvas scales up to 1.4x at most, so the slot caps
          at that height (315px) instead of leaving a band under the canvas. */}
      <div className="relative aspect-video max-h-[315px] w-full overflow-hidden rounded-[13px]">{art}</div>
      <div className="px-2.5 pb-3 pt-4">
        <h3 className="vs-title text-base tracking-[-0.02em]! text-white sm:text-lg">{title}</h3>
        <p className="mt-1.5 text-sm leading-5 text-white/50">{description}</p>
      </div>
    </div>
  );
}

export function ShowcaseGridSection() {
  return (
    <section className="w-full py-10 sm:py-14 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="vs-title vs-title-fade max-w-[18ch] text-balance text-[30px] leading-[1.04] sm:text-[44px] lg:text-[56px]">
              Verlab has everything you need to <span className="text-[#2f62ff] [-webkit-text-fill-color:#2f62ff]">go viral.</span>
            </h2>
            <p className="mt-4 text-base text-white/55 sm:text-lg">
              One toolkit for every step, from finding a niche to shipping the video.
            </p>
          </div>
          <a href="/pricing" className="vs-btn h-11 shrink-0 px-6 text-base">
            Get Started
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
          </a>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:mt-12 md:grid-cols-3 md:gap-4">
          {[...ROW_1, ...ROW_2].map((tool) => (
            <ToolCard key={tool.title} {...tool} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 md:mt-4 md:grid-cols-2 md:gap-4">
          {ROW_3.map((tool) => (
            <ToolCard key={tool.title} {...tool} />
          ))}
        </div>
      </div>
    </section>
  );
}
