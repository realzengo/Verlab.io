"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { APP_URL } from "@/lib/constants";
import { TOOL_CREDIT_COSTS, getClippingCost, getImageGenerationCost, getVideoGenerationCost, getVoiceoverSegmentCost } from "@/lib/config/pricing";
import { cn } from "@/lib/utils";
import { SiteTitle } from "./Reveal";

const PICTURES = 8;

// Every cost is the app's own price for that job.
const PLANS: { name: string; text: string; href: string; clip: string; steps: { name: string; text: string; cost: number }[] }[] = [
  {
    name: "A story short",
    text: "Script, voice and pictures",
    href: "/scripts",
    clip: "/videos/made/pirate",
    steps: [
      { name: "Write the script", text: "Hook, story and payoff", cost: TOOL_CREDIT_COSTS.script.generation },
      { name: "Record the voice", text: "About 40 seconds", cost: getVoiceoverSegmentCost(600) },
      { name: "Make the scenes", text: `${PICTURES} pictures, Nano Banana 2`, cost: getImageGenerationCost({ model: "Nano Banana 2", resolution: "1K", quality: "auto", outputs: PICTURES, hasReferenceImage: false }) },
    ],
  },
  {
    name: "Clips from a long video",
    text: "One upload, a week of posts",
    href: "/clipping",
    clip: "/videos/wall/hostess",
    steps: [
      { name: "Paste a YouTube link", text: "A video you own or may use", cost: 0 },
      { name: "Get your clips", text: "From a 30-minute video", cost: getClippingCost(1800) },
      { name: "Change what you like", text: "Captions, hook and length", cost: 0 },
    ],
  },
  {
    name: "My version of a hit",
    text: "Keep the format, change the topic",
    href: "/bend",
    clip: "/videos/made/farmer",
    steps: [
      { name: "Study the channel", text: "What makes its videos work", cost: TOOL_CREDIT_COSTS.nicheBend.analyzeScrape },
      { name: "Pick a new topic", text: "You get the full playbook", cost: TOOL_CREDIT_COSTS.nicheBend.sop },
      { name: "Write the script", text: "Same format, your topic", cost: TOOL_CREDIT_COSTS.script.generation },
    ],
  },
  {
    name: "One AI video",
    text: "From a sentence",
    href: "/video-generator",
    clip: "/videos/made/lobster",
    steps: [
      { name: "Describe it", text: "Or start from a picture", cost: 0 },
      { name: "Make the video", text: "6 seconds, Grok Imagine", cost: getVideoGenerationCost({ model: "Grok Imagine", durationSeconds: 6, outputs: 1, resolution: "720p" }) },
    ],
  },
];

const TERMS = ["What you make is yours", "A failed job costs nothing", "Unused credits roll over", "14-day refund"];

/** What a visitor asks first: what can I make, how, and what does it cost. */
export function FirstVideo() {
  const [picked, setPicked] = useState(0);
  const plan = PLANS[picked];
  const total = plan.steps.reduce((sum, step) => sum + step.cost, 0);

  return (
    <section className="mx-auto w-full max-w-[1128px] px-4 sm:px-6">
      <SiteTitle text="Pick one to see the steps and what it costs.">What will you make first?</SiteTitle>

      <div className="mt-7 grid gap-3 sm:mt-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-5">
        <div role="group" aria-label="What to make" className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-3">
          {PLANS.map((item, i) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={i === picked}
              onClick={() => setPicked(i)}
              className={cn(
                "rounded-[16px] px-4 py-3.5 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:rounded-[20px] sm:px-6 sm:py-5",
                i === picked ? "bg-[#1470e6] text-white" : "bg-[#f6f7f8] text-heading hover:bg-[#eef0f3]"
              )}
            >
              <span className="block text-[15px] font-semibold leading-5 tracking-[-0.02em] sm:text-[19px] sm:leading-6">{item.name}</span>
              <span className={cn("mt-1 block text-[13px] leading-[18px] sm:text-[15px] sm:leading-[22px]", i === picked ? "text-white/85" : "text-body")}>{item.text}</span>
            </button>
          ))}
        </div>

        <div aria-live="polite" className="flex gap-5 rounded-[20px] bg-[#f6f7f8] p-4 sm:gap-8 sm:rounded-[24px] sm:p-7">
          <span aria-hidden className="relative hidden aspect-[9/16] w-[190px] shrink-0 self-center overflow-hidden rounded-[18px] bg-[#e6e9ee] sm:block">
            <LoopVideo key={plan.clip} src={`${plan.clip}.mp4`} poster={`${plan.clip}.jpg`} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <ol className="lg:min-h-[228px]">
              {plan.steps.map((step, i) => (
                <li key={step.name} className="flex items-center gap-3 border-b border-[#e4e6ea] py-3.5 first:pt-1 sm:gap-4 sm:py-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[13px] font-semibold tabular-nums text-[#0b5ed6]">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-5 tracking-[-0.02em] text-heading sm:text-[17px]">{step.name}</span>
                    <span className="mt-0.5 block text-[13px] leading-[18px] text-body sm:text-[14px]">{step.text}</span>
                  </span>
                  <span className="shrink-0 text-[14px] font-medium tabular-nums text-heading">{step.cost || "Free"}</span>
                </li>
              ))}
            </ol>
            <div className="mt-auto flex items-center justify-between gap-3 pt-5">
              <p className="text-[13px] leading-[18px] text-body sm:text-[14px]">
                In total
                <span className="block text-[20px] font-semibold leading-6 tracking-[-0.03em] tabular-nums text-heading sm:text-[24px] sm:leading-8">{total} credits</span>
              </p>
              <Link href={`${APP_URL}${plan.href}`} className="vs-btn h-11 shrink-0 gap-1.5 rounded-[12px]! px-5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                Start
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-3 sm:mt-9 lg:flex lg:justify-between">
        {TERMS.map((term) => (
          <li key={term} className="flex items-start gap-2 text-[13px] font-medium leading-5 text-heading sm:text-[15px]">
            <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#1470e6]" strokeWidth={3} />
            {term}
          </li>
        ))}
      </ul>
    </section>
  );
}
