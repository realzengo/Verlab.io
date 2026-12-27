import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Coins, MessageSquareText, Mic, Quote, Repeat2, TrendingUp, VenetianMask, type LucideIcon } from "lucide-react";
import { ChatGPTMarkIcon, ClaudeMarkIcon } from "@/components/landing/AssistantIcons";
import { BendScene, ExtractScene, FindScene } from "@/components/landing/home/StepScenes";
import { ChatStage } from "@/components/studio/ChatStage";
import { ToolFilm, type ToolFilmName } from "@/components/dashboard/ToolFilm";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { APP_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Reveal, SiteTitle } from "./Reveal";
import { ToolArc } from "./ToolArc";
import { VideoWall } from "./VideoWall";

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";
export const WRAP = "mx-auto w-full max-w-[1328px] px-4 sm:px-6";

// ---------------------------------------------------------------------------
// The models under the film
// ---------------------------------------------------------------------------

const MODELS: { name: string; logo?: string }[] = [
  { name: "Kling", logo: "/logos/ai/kling.svg" },
  { name: "Veo", logo: "/logos/ai/google-color.svg" },
  { name: "Sora", logo: "/logos/ai/sora.svg" },
  { name: "Seedance", logo: "/logos/ai/seedance.webp" },
  { name: "GPT Image", logo: "/logos/ai/chatgpt.png" },
  { name: "Nano Banana", logo: "/logos/ai/gemini.svg" },
  { name: "Grok Imagine", logo: "/logos/ai/grok.svg" },
  { name: "ElevenLabs" },
];

export function ModelStrip() {
  return (
    <div className="text-center">
      <p className="text-[13px] text-subtle sm:text-[15px]">Create with the best AI models</p>
      <div className="st-marquee-box st-fade-x mx-auto mt-5 max-w-[900px] overflow-hidden">
        <div className="st-marquee" style={{ "--st-time": "34s" } as React.CSSProperties}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center gap-8 pr-8 sm:gap-12 sm:pr-12">
              {MODELS.map((model) => (
                <li key={model.name} className="flex items-center gap-2 whitespace-nowrap text-[16px] font-semibold tracking-[-0.03em] text-[#3f4550] sm:gap-2.5 sm:text-[19px]">
                  {model.logo && <Image src={model.logo} alt="" width={44} height={44} className="h-[18px] w-[18px] object-contain sm:h-[22px] sm:w-[22px]" />}
                  {model.name}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Everything you need: every tool, in its own film
// ---------------------------------------------------------------------------

const TOOLS: { name: string; text: string; href: string; film: ToolFilmName; wide?: boolean }[] = [
  { name: "Niche Finder", text: "Spot the niche before it gets crowded.", href: "/niches", film: "niches", wide: true },
  { name: "Image Generator", text: "Covers and thumbnails that stop the scroll.", href: "/image-generator", film: "image", wide: true },
  { name: "Scriptwriter", text: "Hook, story, payoff, written for you.", href: "/scripts", film: "script" },
  { name: "Voiceover", text: "A natural voice for every line.", href: "/voiceover-generator", film: "voice" },
  { name: "Transcript Extractor", text: "Every word of any short, with timestamps.", href: "/transcripts", film: "transcript" },
  { name: "Video Generator", text: "Any idea, a finished video.", href: "/video-generator", film: "video" },
  { name: "Clipping", text: "One long video, a week of clips.", href: "/clipping", film: "clipping" },
  { name: "Niche Bending", text: "Bend a winning format until it is yours.", href: "/bend", film: "bend" },
];

export function EverythingSection() {
  return (
    <section id="tools" className={cn(WRAP, "scroll-mt-24")}>
      <div className="max-sm:-mx-4">
      <SiteTitle
        action={
          <Link href="/pricing" className={cn("vs-btn-glass h-12 rounded-[14px] px-7 text-[15px]", FOCUS)}>
            See Plans
          </Link>
        }
      >
        Verlab has <span className="text-[#1470e6]">everything</span>
        <br /> you need to go viral
      </SiteTitle>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-14 sm:gap-x-4 sm:gap-y-9 lg:grid-cols-6 lg:gap-x-5 lg:gap-y-12">
        {TOOLS.map((tool, i) => (
          <Reveal key={tool.href} delay={(tool.wide ? i : (i - 2) % 3) * 0.08} className={tool.wide ? "max-sm:col-span-2 lg:col-span-3" : "lg:col-span-2"}>
            <Link href={`${APP_URL}${tool.href}`} className={cn("group block rounded-[18px] sm:rounded-[24px]", FOCUS)}>
              <span className="relative block aspect-video overflow-hidden rounded-[18px] sm:rounded-[24px]">
                <ToolFilm name={tool.film} />
              </span>
              <span className="mt-2.5 flex items-center justify-between gap-4 px-0.5 sm:mt-4 sm:px-1">
                <span>
                  <span className="block text-[15px] font-semibold leading-5 tracking-[-0.02em] text-heading sm:text-[19px] sm:leading-6 sm:tracking-[-0.03em]">{tool.name}</span>
                  <span className="mt-0.5 block text-[13px] leading-[18px] text-body sm:mt-1 sm:text-[15px] sm:leading-[22px]">{tool.text}</span>
                </span>
                <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-heading sm:flex shadow-[inset_0_0_0_1px_rgba(12,18,32,0.1)] transition-transform duration-300 group-hover:translate-x-1">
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

const STEPS = [
  { title: "Find a viral niche", text: "Start with a proven video that already has millions of views.", Scene: FindScene },
  { title: "Extract the formula", text: "The AI keeps the template, the hook and the pattern, and drops the topic.", Scene: ExtractScene },
  { title: "Bend and dominate", text: "Swap the topic, keep the psychology, and get your own script.", Scene: BendScene },
];

export function StepsSection() {
  return (
    <section className={WRAP}>
      <SiteTitle text="From somebody else's hit to your own video.">Go viral in 3 simple steps</SiteTitle>
      <ol className="st-steps mt-7 grid gap-x-6 gap-y-9 sm:mt-14 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <Reveal delay={i * 0.1}>
              <step.Scene />
              <p className="mt-4 text-[13px] font-semibold text-[#0b5ed6] sm:mt-5 sm:text-[14px]">Step {i + 1}</p>
              <h3 className="mt-0.5 text-[19px] font-semibold sm:mt-1 sm:text-[21px] tracking-[-0.03em] text-heading">{step.title}</h3>
              <p className="mt-1 max-w-[360px] text-[15px] sm:mt-1.5 sm:text-[16px] leading-[1.55] text-body">{step.text}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------------------
// The wall of videos
// ---------------------------------------------------------------------------

export function WallSection() {
  return (
    <section data-tone="dark" className="st-dark st-dusk relative isolate overflow-hidden pb-16 pt-16 sm:pb-24 sm:pt-32">
      <SiteTitle
        dark
        text="Verlab follows TikTok and YouTube every day and brings you the faceless videos that just took off."
        action={
          <Link href={`${APP_URL}/niches`} className={cn("vs-btn h-12 px-7 text-[15px]", FOCUS, "focus-visible:ring-offset-[#01040c]")}>
            Open the Niche Finder
          </Link>
        }
      >
        See what blows up before everybody else
      </SiteTitle>
      <VideoWall className="mt-8 sm:mt-16" />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Perks
// ---------------------------------------------------------------------------

const PERKS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: TrendingUp, title: "Be early", text: "See a niche while it is still rising, before everybody copies it." },
  { icon: VenetianMask, title: "Stay faceless", text: "Videos led by a presenter are filtered out, so every idea is one you can make." },
  { icon: Repeat2, title: "Keep the pattern", text: "The hook, the pace and the payoff stay. Only the topic changes." },
  { icon: Mic, title: "Sound like you", text: "Clone your voice once and use it for every script." },
  { icon: Coins, title: "Pay once", text: "One credit balance covers every tool and every model." },
  { icon: MessageSquareText, title: "Stay hands-free", text: "Ask from Claude or ChatGPT and the finished video lands in the chat." },
];

export function PerksSection() {
  return (
    <section className={WRAP}>
      <Reveal className="flex flex-col gap-3 max-md:items-center max-md:text-center md:flex-row md:gap-4 md:items-start md:justify-between">
        <h2 className="st-title st-h2 text-heading">Perks of Verlab</h2>
        <p className="max-w-[330px] text-[15px] leading-[1.55] text-body sm:text-[18px] md:pt-2">Built by faceless creators, for people starting and growing a page.</p>
      </Reveal>
      <dl className="mt-9 grid gap-x-12 gap-y-7 sm:mt-20 sm:grid-cols-2 sm:gap-y-16 lg:grid-cols-3">
        {PERKS.map((perk, i) => (
          <Reveal key={perk.title} delay={(i % 3) * 0.06} className="max-sm:relative max-sm:pl-10">
            <perk.icon aria-hidden className="h-[22px] w-[22px] text-[#1f6fe5] max-sm:absolute max-sm:left-0 max-sm:top-0.5 sm:mb-5 sm:h-[26px] sm:w-[26px]" strokeWidth={1.75} />
            <dt className="text-[16px] font-semibold tracking-[-0.02em] text-heading sm:text-[18px]">{perk.title}</dt>
            <dd className="mt-1 max-w-[330px] text-[15px] leading-[1.5] text-body sm:mt-2.5 sm:text-[16px] sm:leading-[1.6]">{perk.text}</dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Niche Bending, under the lamp
// ---------------------------------------------------------------------------

const KEPT = [
  { label: "Hook", note: "Stays", className: "left-[6%] top-[22%] lg:left-[11%]", line: "M0 24 C 90 24, 90 120, 190 120", lineClass: "left-full top-1/2" },
  { label: "Pacing", note: "Stays", className: "left-[2%] top-[62%] lg:left-[7%]", line: "M0 24 C 100 24, 120 -10, 230 -10", lineClass: "left-full top-1/2" },
  { label: "Payoff", note: "Stays", className: "right-[5%] top-[18%] lg:right-[10%]", line: "M0 24 C 90 24, 90 140, 190 140", lineClass: "right-full top-1/2 -scale-x-100" },
  { label: "Topic", note: "Becomes yours", swap: true, className: "right-[1%] top-[60%] lg:right-[6%]", line: "M0 24 C 100 24, 120 0, 210 0", lineClass: "right-full top-1/2 -scale-x-100" },
];

/** One of the shorts, playing inside its white edge. */
function Clip({ name, className }: { name: string; className: string }) {
  return (
    <span className={cn("block overflow-hidden bg-[#0a1226]", className)}>
      <LoopVideo src={`/videos/wall/${name}.mp4`} poster={`/videos/wall/${name}.jpg`} />
    </span>
  );
}

export function BendSection() {
  return (
    <section data-tone="dark" className="st-dark relative isolate overflow-hidden pb-16 pt-16 sm:pb-24 sm:pt-32">
      <SiteTitle
        dark
        text="Take a video that already works, keep what made it work, and move it to a topic nobody is covering."
        action={
          <Link href={`${APP_URL}/bend`} className={cn("vs-btn h-12 px-7 text-[15px]", FOCUS, "focus-visible:ring-offset-[#01040c]")}>
            Bend a video
          </Link>
        }
      >
        Bend a winning format
      </SiteTitle>
      <div aria-hidden className={cn(WRAP, "relative h-[430px] sm:h-[600px]")}>
        <span className="st-lamp absolute left-1/2 top-0 h-full w-[min(1000px,140vw)] -translate-x-1/2" />
        <span className="absolute bottom-[34px] left-1/2 h-[90px] w-[620px] max-w-[96vw] -translate-x-1/2 rounded-[50%] bg-[#1c6cf0] opacity-60 blur-[44px]" />
        {/* A folder with three videos coming out of it */}
        <div className="absolute bottom-[10px] left-1/2 h-[380px] w-[330px] -translate-x-1/2 max-sm:scale-90 sm:bottom-[70px] sm:h-[440px] sm:w-[400px]">
          <span className="absolute inset-x-3 bottom-3 h-[226px] rounded-[34px] bg-[linear-gradient(180deg,#2a93ff,#0b4fbe)] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] sm:h-[262px]" />
          <span className="st-rise-card absolute bottom-[96px] left-3 [--tilt:-10deg] sm:left-4">
            <Clip name="bend-skeleton" className="h-[220px] w-[132px] rounded-[20px] shadow-[0_0_0_3px_rgba(255,255,255,0.9),0_30px_50px_-20px_rgba(0,0,0,0.9)] sm:h-[260px] sm:w-[156px]" />
          </span>
          <span className="st-rise-card absolute bottom-[96px] right-3 [--tilt:10deg] [animation-delay:-2.6s] sm:right-4">
            <Clip name="bend-rival" className="h-[220px] w-[132px] rounded-[20px] shadow-[0_0_0_3px_rgba(255,255,255,0.9),0_30px_50px_-20px_rgba(0,0,0,0.9)] sm:h-[260px] sm:w-[156px]" />
          </span>
          <span className="st-rise-card absolute bottom-[104px] left-1/2 -ml-[78px] [--tilt:0deg] [animation-delay:-1.3s] sm:-ml-[94px]">
            <Clip name="bend-gatekeeper" className="h-[262px] w-[156px] rounded-[22px] shadow-[0_0_0_3px_#fff,0_30px_60px_-16px_rgba(0,0,0,0.9)] sm:h-[318px] sm:w-[188px]" />
          </span>
          <span className="st-pocket absolute inset-x-0 bottom-0 flex h-[176px] items-center justify-center rounded-[34px] sm:h-[204px]">
            <Image src="/logo-mark-white.png" alt="" width={230} height={200} className="h-[60px] w-auto drop-shadow-[0_6px_18px_rgba(0,20,80,0.5)] sm:h-[74px]" />
          </span>
        </div>
        {KEPT.map((item, i) => (
          <div key={item.label} className={cn("absolute hidden md:block", item.className)}>
            <svg viewBox="0 0 230 150" fill="none" className={cn("absolute hidden h-[150px] w-[230px] overflow-visible lg:block", item.lineClass)} style={{ marginTop: -24 }}>
              <path d={item.line} stroke={item.swap ? "#6db6ff" : "rgba(255,255,255,0.34)"} strokeWidth="1.6" className="st-flow" />
            </svg>
            <div className="st-chip st-bob flex items-center gap-3 py-3 pl-3 pr-6" style={{ animationDelay: `${i * -2.1}s` }}>
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-[11px] text-white", item.swap ? "bg-[linear-gradient(180deg,#2a93ff,#0b5ed6)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]" : "bg-white/10")}>
                {item.swap ? <Repeat2 className="h-[19px] w-[19px]" /> : <Check className="h-[18px] w-[18px]" strokeWidth={2.5} />}
              </span>
              <span>
                <span className="block text-[16px] font-semibold leading-5 text-white">{item.label}</span>
                <span className="mt-0.5 block text-[13px] leading-[18px] text-white/60">{item.note}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
      <ul className={cn(WRAP, "relative z-[12] grid grid-cols-2 gap-2 md:hidden")}>
        {KEPT.map((item) => (
          <li key={item.label} className="st-chip flex items-center gap-2.5 p-2.5">
            <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-white", item.swap ? "bg-[linear-gradient(180deg,#2a93ff,#0b5ed6)]" : "bg-white/10")}>
              {item.swap ? <Repeat2 className="h-4 w-4" /> : <Check className="h-4 w-4" strokeWidth={2.5} />}
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold leading-[18px] text-white">{item.label}</span>
              <span className="block text-[12px] leading-4 text-white/60">{item.note}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Inside the assistants
// ---------------------------------------------------------------------------

function Assistant({ icon, name, side }: { icon: ReactNode; name: string; side: "left" | "right" }) {
  const left = side === "left";
  return (
    <div className={cn("absolute top-[30%] hidden items-start xl:flex", left ? "left-6" : "right-6 flex-row-reverse")}>
      <span className="flex w-[72px] flex-col items-center gap-3 text-[15px] font-medium text-white">
        {icon}
        {name}
      </span>
      <svg aria-hidden viewBox="0 0 84 90" fill="none" className={cn("mt-6 h-[90px] w-[84px]", !left && "-scale-x-100")}>
        <path d="M2 2 C 52 2, 30 84, 82 84" stroke="#6db6ff" strokeWidth="2" className="st-flow" />
      </svg>
    </div>
  );
}

export function AssistantSection() {
  return (
    <section data-tone="dark" className="st-dark st-dusk relative isolate overflow-hidden pb-16 sm:pb-36">
      <SiteTitle
        dark
        text="Connect Claude or ChatGPT and ask for the video in plain words."
        action={
          <Link href="/mcp" className={cn("vs-btn h-12 px-7 text-[15px]", FOCUS, "focus-visible:ring-offset-[#01040c]")}>
            Connect your assistant
          </Link>
        }
      >
        Verlab inside your AI assistant
      </SiteTitle>
      <div className={cn(WRAP, "relative mt-8 sm:mt-16")}>
        <span aria-hidden className="absolute inset-x-[12%] inset-y-[8%] -z-10 rounded-full bg-[#1c6cf0] opacity-55 blur-[90px]" />
        <Assistant side="left" name="Claude" icon={<ClaudeMarkIcon className="h-14 w-14" />} />
        <Assistant side="right" name="ChatGPT" icon={<ChatGPTMarkIcon className="h-14 w-14" />} />
        <div className="mx-auto max-w-[940px]">
          <ChatStage />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Creators
// ---------------------------------------------------------------------------

const QUOTES = [
  { name: "Jonathan", image: "02", quote: "Niche Bending and the MCP alone replaced three tools we were paying for across the team." },
  { name: "Maya", image: "01", quote: "I paste the top videos in my niche and Verlab hands me a bent SOP in seconds." },
  { name: "Zex2d", image: "07", quote: "The pacing and hook data alone paid for the subscription in the first week." },
  { name: "Marcus", image: "05", quote: "I run five niches solo now. Verlab's SOPs mean I'm never staring at a blank timeline." },
  { name: "Priya", image: "04", quote: "We went from guessing formats to shipping a proven script every morning." },
  { name: "Owen", image: "03", quote: "Voice Studio finally sounds like a person, not a robot reading a teleprompter." },
];

export function CreatorsSection() {
  return (
    <section>
      <SiteTitle text="In their own words.">What creators say about Verlab</SiteTitle>
      <div className="st-marquee-box st-fade-x mt-7 overflow-hidden sm:mt-14">
        <div className="st-marquee" style={{ "--st-time": "60s" } as React.CSSProperties}>
          {[0, 1].map((copy) => (
            <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 gap-3 pr-3 sm:gap-5 sm:pr-5">
              {QUOTES.map((item) => (
                <figure key={item.name} className="flex h-[222px] w-[272px] shrink-0 flex-col rounded-[20px] bg-[#f6f7f8] p-5 sm:h-[290px] sm:w-[340px] sm:rounded-[24px] sm:p-7">
                  <Quote aria-hidden className="h-5 w-5 fill-[#1f7df0] sm:h-6 sm:w-6 text-[#1f7df0]" />
                  <blockquote className="mt-3 text-pretty text-[15px] leading-[1.5] sm:mt-5 sm:text-[17px] sm:leading-[1.55] text-heading">{item.quote}</blockquote>
                  <figcaption className="mt-auto flex items-center gap-3 border-t border-[#e4e6ea] pt-3.5 text-[14px] font-semibold text-heading sm:pt-5 sm:text-[15px]">
                    <Image src={`/reviewers/reviewer-${item.image}.jpeg`} alt="" width={80} height={80} className="h-8 w-8 rounded-full object-cover sm:h-10 sm:w-10" />
                    {item.name}
                  </figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Last call
// ---------------------------------------------------------------------------

export function LastCall() {
  return (
    <ToolArc>
      <Reveal className="mx-auto flex max-w-[640px] flex-col items-center px-4 text-center">
        <h2 className="st-title st-h2 text-heading">
          Launch your next
          <br />
          faceless page today
        </h2>
        <p className="mt-3 max-w-[300px] text-balance text-[15px] leading-[1.55] text-body sm:mt-4 sm:max-w-none sm:text-[18px]">Pick a niche this morning, post the first video tonight.</p>
        <Link href="/pricing" className={cn("vs-btn mt-5 h-12 w-full rounded-[13px]! px-8 text-[15px] sm:mt-7 sm:h-13 sm:w-auto sm:rounded-[14px]! sm:text-[16px]", FOCUS)}>
          Get Started
        </Link>
      </Reveal>
    </ToolArc>
  );
}
