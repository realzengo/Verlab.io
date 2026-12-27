import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, ArrowUp, Check, ChevronDown, Pause, Play, Scissors, Search, Shuffle, Sparkles } from "lucide-react";
import { ClaudeMarkIcon } from "@/components/landing/AssistantIcons";
import { TikTokIcon, YouTubeIcon } from "@/components/landing/PlatformIcons";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { cn } from "@/lib/utils";
import { TranscriptPanel } from "./TranscriptPanel";

// Every tool as its own screen, drawn at full size and cut by the stage's
// lower edge. Decoration only: the names under the stage say what each is.

const LINE = "border-[#e8ecf3]";
const INK = "text-[#0a0b0d]";
const SOFT = "text-[#646c7b]";

function Still({ file, className, sizes = "320px", focus = "50% 50%" }: { file: string; className?: string; sizes?: string; focus?: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-[#e9edf4]", className)}>
      <Image src={`/images/studio/${file}.jpg`} alt="" fill sizes={sizes} quality={90} className="object-cover" style={{ objectPosition: focus }} />
    </span>
  );
}

/** A piece of one of the owner's own shorts, playing. */
function Clip({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-[#0a1226]", className)}>
      <LoopVideo src={`/videos/tour/${name}.mp4`} poster={`/videos/tour/${name}.jpg`} />
    </span>
  );
}

function Tag({ children, on }: { children: ReactNode; on?: boolean }) {
  return <span className={cn("flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-[10px] px-3 text-[13px] font-medium", on ? "bg-[#e6f0ff] text-[#0b5ed6]" : cn(INK, "shadow-[inset_0_0_0_1px_#e2e7ef]"))}>{children}</span>;
}

/** Bars of a voice. The shape comes from the seed, so it is the same on the server. */
function Wave({ seed, bars = 44, played = 0, className }: { seed: number; bars?: number; played?: number; className?: string }) {
  return (
    <span className={cn("flex items-center justify-between gap-[2px]", className)}>
      {Array.from({ length: bars }, (_, i) => {
        const h = Math.round(18 + 82 * Math.abs(Math.sin(i * 0.9 + seed) * Math.cos(i * 0.37 + seed * 2)));
        return <span key={i} className={cn("w-[3px] shrink-0 rounded-full", i / bars < played ? "bg-[#1f7df0]" : "bg-[#cfd7e4]")} style={{ height: `${h}%` }} />;
      })}
    </span>
  );
}

// Counted in Verlab's own library on 27 December 2026.
const NICHES = [
  { name: "Entertainment", videos: 553, views: "2.6B", clip: "coin" },
  { name: "Crime", videos: 598, views: "1.3B", clip: "crime" },
  { name: "History", videos: 1141, views: "1.2B", clip: "history" },
  { name: "Storytelling", videos: 721, views: "1B", clip: "story" },
  { name: "3D animation", videos: 57, views: "203M", clip: "father" },
];

function NichesPanel() {
  return (
    <div className="p-4 sm:p-7">
      <div className="flex gap-2">
        <span className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-[13px] bg-[#f4f5f7] px-4 text-[15px] text-[#646c7b]">
          <Search className="h-4 w-4 shrink-0" /> <span className="truncate">Search a niche or a topic</span>
        </span>
        <span className="hidden gap-2 sm:flex">
          <span className="flex h-11 items-center gap-2 rounded-[13px] bg-[#0a0b0d] px-4 text-[14px] font-medium text-white">Rising now</span>
          <span className={cn("flex h-11 items-center gap-2.5 rounded-[13px] px-4 shadow-[inset_0_0_0_1px_#e2e7ef]", INK)}>
            <TikTokIcon className="h-4 w-4" />
            <YouTubeIcon className="h-3.5 w-auto" />
          </span>
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-5 sm:gap-4">
        {NICHES.map((niche) => (
          <div key={niche.name}>
            <Clip name={niche.clip} className="h-[230px] rounded-[18px] sm:h-[310px] [&_video]:object-[50%_78%]" />
            <p className={cn("mt-3 flex items-baseline justify-between gap-2 text-[16px] font-semibold tracking-[-0.02em]", INK)}>
              <span className="truncate">{niche.name}</span> <span className="tabular-nums">{niche.views}</span>
            </p>
            <p className={cn("mt-0.5 flex justify-between text-[13px]", SOFT)}>
              {niche.videos.toLocaleString("en-US")} videos <span>views</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

const KEPT = ["The hook", "The order of the story", "The pace of the cuts", "The payoff"];

function BendPanel() {
  return (
    <div className="grid h-full grid-cols-1 gap-5 p-5 sm:grid-cols-[1fr_1.7fr_1fr] sm:gap-5 sm:px-6 sm:pt-9 lg:grid-cols-[1fr_1.15fr_1fr] lg:gap-9 lg:px-12">
      <div className="hidden sm:block">
        <p className={cn("truncate text-[14px] font-medium", SOFT)}>The video that worked</p>
        <Clip name="pirate" className="mt-3 h-[520px] rounded-[20px]" />
      </div>
      <div className="flex flex-col sm:pt-9">
        <div className="mb-4 flex items-center justify-center gap-3 sm:hidden">
          <Clip name="pirate" className="h-[190px] w-[107px] rounded-[16px]" />
          <ArrowRight className="h-5 w-5 shrink-0 text-[#1f7df0]" />
          <Clip name="rome" className="h-[190px] w-[107px] rounded-[16px]" />
        </div>
        <p className={cn("text-[21px] font-semibold tracking-[-0.03em]", INK)}>What stays the same</p>
        <ul className={cn("mt-3 divide-y divide-[#e8ecf3] text-[16px] font-medium", INK)}>
          {KEPT.map((item) => (
            <li key={item} className="flex h-[52px] items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e6f0ff] text-[#0b5ed6]">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-[16px] bg-[#f3f7fe] p-4">
          <p className={cn("flex items-center gap-2 text-[14px] font-medium", SOFT)}>
            <Shuffle className="h-4 w-4 text-[#1f7df0]" /> Only the topic changes
          </p>
          <p className={cn("mt-2.5 flex items-center gap-3 whitespace-nowrap text-[17px] font-semibold", INK)}>
            Pirates <ArrowRight className="h-4 w-4 text-[#1f7df0]" /> Ancient Rome
          </p>
        </div>
        <span className="vs-btn mt-4 h-12 text-[15px]">Bend this video</span>
      </div>
      <div className="hidden sm:block">
        <p className={cn("text-[14px] font-medium", SOFT)}>Your version</p>
        <Clip name="rome" className="mt-3 h-[520px] rounded-[20px]" />
      </div>
    </div>
  );
}

const MODELS = [
  { name: "Veo 3 Quality", logo: "/logos/ai/google-color.svg" },
  { name: "Kling 3.0", logo: "/logos/ai/kling.svg" },
  { name: "Seedance 2.5", logo: "/logos/ai/seedance.webp" },
  { name: "Sora 2", logo: "/logos/ai/sora.svg" },
];

function VideoPanel() {
  return (
    <div className="grid h-full content-start sm:grid-cols-[340px_1fr] sm:content-stretch">
      <div className={cn("p-5 pb-3 sm:border-r sm:p-8", LINE)}>
        <p className={cn("text-[14px] font-medium", SOFT)}>Prompt</p>
        <p className={cn("mt-2 rounded-[14px] bg-[#f3f5f9] p-4 text-[16px] leading-[1.5]", INK)}>3D film look. A son leaves home at night after a fight with his parents.</p>
        <p className={cn("mt-5 hidden text-[14px] font-medium sm:block", SOFT)}>Model</p>
        <ul className="mt-2 hidden gap-1.5 sm:grid">
          {MODELS.map((model, i) => (
            <li key={model.name} className={cn("flex h-12 items-center gap-3 rounded-[12px] px-3.5 text-[15px] font-medium", INK, i === 0 ? "bg-[#eef5ff] shadow-[inset_0_0_0_1.5px_#1f7df0]" : "shadow-[inset_0_0_0_1px_#e8ecf3]")}>
              <Image src={model.logo} alt="" width={44} height={44} className="h-[22px] w-[22px] object-contain" />
              {model.name}
              {i === 0 && <Check className="ml-auto h-4 w-4 text-[#1f7df0]" strokeWidth={2.75} />}
            </li>
          ))}
        </ul>
        <span className="vs-btn mt-3 h-12 w-full text-[15px] sm:mt-5">Generate</span>
      </div>
      <div className="px-5 sm:p-8">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {["mother", "father", "door"].map((name) => (
            <Clip key={name} name={name} className="h-[210px] rounded-[14px] sm:h-[470px] sm:rounded-[20px]" />
          ))}
        </div>
      </div>
    </div>
  );
}

function ImagePanel() {
  return (
    <div className="p-5 sm:p-8">
      <div className="flex items-center gap-3 rounded-[16px] p-2 pl-5 shadow-[inset_0_0_0_1px_#dfe5ef]">
        <span className={cn("min-w-0 flex-1 truncate text-[16px]", INK)}>A silver car driving out of the fire, night, long exposure</span>
        <span className="hidden sm:block">
          <Tag>
            Nano Banana <ChevronDown className="h-3.5 w-3.5" />
          </Tag>
        </span>
        <span className="vs-btn h-11 px-5 text-[14px]">
          <Sparkles className="mr-2 h-4 w-4" /> Generate
        </span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_1fr_1fr] sm:gap-4">
        {["car-tall", "dancer", "robot-tall", "astronaut"].map((file) => (
          <Still key={file} file={file} sizes="280px" className="h-[230px] rounded-[18px] sm:h-[440px]" />
        ))}
      </div>
    </div>
  );
}

const CLIPS = [
  { name: "coin", title: "Two rivals, one coin", time: "0:41" },
  { name: "mask", title: "One wore a mask", time: "0:36" },
  { name: "juno", title: "Then came Juno", time: "0:52" },
  { name: "hide", title: "How do you hide it?", time: "0:29" },
];

function ClippingPanel() {
  return (
    <div className="p-5 sm:p-8">
      <div className="flex items-center gap-2.5">
        <Scissors className="h-[18px] w-[18px] text-[#1f7df0]" />
        <p className={cn("text-[19px] font-semibold tracking-[-0.03em]", INK)}>Four clips from one long video</p>
      </div>
      <div className="relative mt-5 h-[76px] overflow-hidden rounded-[14px] bg-[#f3f6fb] px-4">
        <Wave seed={3} bars={190} className="h-full min-w-[1040px]" />
        {[8, 31, 55, 79].map((left) => (
          <span key={left} className="absolute inset-y-0 w-[13%] rounded-[12px] bg-[#1f7df0]/16 shadow-[inset_0_0_0_2px_#1f7df0]" style={{ left: `${left}%` }} />
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {CLIPS.map((clip) => (
          <div key={clip.name}>
            <span className="relative block">
              <Clip name={clip.name} className="h-[220px] rounded-[18px] sm:h-[330px]" />
              <span className="absolute bottom-3 right-3 rounded-[8px] bg-black/75 px-2 py-1 text-[12px] font-medium tabular-nums text-white">{clip.time}</span>
            </span>
            <p className={cn("mt-3 text-[15px] font-semibold tracking-[-0.01em]", INK)}>{clip.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const SCRIPT = [
  { part: "Hook", text: "This old farmer won one of the hardest races on Earth, partly because his alarm went off too early." },
  { part: "Build", text: "In 1983, the best runners in Australia lined up to run 544 miles. Then a potato farmer showed up in overalls and work boots." },
  { part: "Twist", text: "The first night, his alarm went off at 2 in the morning. So he just kept going in the dark." },
  { part: "Payoff", text: "And after that, he barely slept at all." },
];

function ScriptPanel() {
  return (
    <div className="grid h-full sm:grid-cols-[1fr_300px]">
      <div className="p-5 sm:px-12 sm:pt-10">
        <p className={cn("st-title text-[24px] sm:text-[30px]", INK)}>The farmer who forgot to sleep</p>
        <div className="mt-6 grid gap-5 sm:gap-6">
          {SCRIPT.map((item) => (
            <div key={item.part} className="grid gap-1.5 sm:grid-cols-[92px_1fr] sm:gap-4">
              <p className="pt-0.5 text-[14px] font-semibold text-[#0b5ed6]">{item.part}</p>
              <p className={cn("text-[17px] leading-[1.6] sm:text-[19px]", INK)}>{item.text}</p>
            </div>
          ))}
        </div>
      </div>
      <div className={cn("hidden border-l p-8 sm:block", LINE)}>
        <p className={cn("text-[14px] font-medium", SOFT)}>The finished short</p>
        <Clip name="farmer" className="mt-3 h-[340px] rounded-[18px]" />
        <span className="vs-btn mt-4 h-12 w-full text-[15px]">Send to Voiceover</span>
      </div>
    </div>
  );
}

const VOICES = [
  { id: "andre", name: "Andre", note: "Deep and calm" },
  { id: "claire", name: "Claire", note: "Warm storyteller" },
  { id: "kai", name: "Kai", note: "Young, high energy" },
  { id: "hana", name: "Hana", note: "Soft and close" },
  { id: "mateo", name: "Mateo", note: "Movie trailer" },
];

function VoicePanel() {
  return (
    <ul>
      {VOICES.map((voice, i) => (
        <li key={voice.id} className={cn("flex h-[104px] items-center gap-4 border-b px-5 sm:h-[112px] sm:gap-6 sm:px-10", LINE, i === 0 && "bg-[#f3f8ff]")}>
          <Image src={`/clone-presets/${voice.id}.jpg`} alt="" width={128} height={128} className="h-14 w-14 rounded-full object-cover sm:h-16 sm:w-16" />
          <span className="w-[150px] shrink-0">
            <span className={cn("block text-[17px] font-semibold tracking-[-0.02em]", INK)}>{voice.name}</span>
            <span className={cn("mt-0.5 block text-[14px]", SOFT)}>{voice.note}</span>
          </span>
          <Wave seed={i * 1.7 + 1} bars={104} played={i === 0 ? 0.46 : 0} className="hidden h-11 min-w-0 flex-1 overflow-hidden sm:flex" />
          <span className={cn("ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full", i === 0 ? "vs-btn rounded-full! p-0" : cn(INK, "shadow-[inset_0_0_0_1px_#dfe5ef]"))}>
            {i === 0 ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ChatPanel() {
  return (
    <div className="mx-auto flex h-full max-w-[860px] flex-col p-5 sm:pt-9">
      <p className={cn("ml-auto max-w-[80%] rounded-[20px] rounded-br-[6px] bg-[#f1f4f9] px-5 py-3.5 text-[16px] leading-[1.5] sm:text-[17px]", INK)}>Use Verlab to make three shorts, each with a different hero.</p>
      <p className={cn("mt-7 flex items-center gap-3 text-[16px] sm:text-[17px]", INK)}>
        <ClaudeMarkIcon className="h-7 w-7" /> Done. Three videos, voiced and captioned.
      </p>
      <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-4">
        {["pirate-chat", "farmer-chat", "juno"].map((name) => (
          <Clip key={name} name={name} className="h-[190px] rounded-[18px] sm:h-[270px]" />
        ))}
      </div>
      <p className="mt-5 flex items-center rounded-[18px] p-2 pl-5 text-[16px] text-[#6a7282] shadow-[inset_0_0_0_1px_#dfe5ef]">
        Ask for another one
        <span className="vs-btn ml-auto h-11 w-11 rounded-[12px]! p-0">
          <ArrowUp className="h-[18px] w-[18px]" />
        </span>
      </p>
    </div>
  );
}

export const TOOL_PANELS = {
  niches: NichesPanel,
  bend: BendPanel,
  transcript: TranscriptPanel,
  video: VideoPanel,
  image: ImagePanel,
  clipping: ClippingPanel,
  script: ScriptPanel,
  voice: VoicePanel,
  chat: ChatPanel,
} satisfies Record<string, () => ReactNode>;

export type ToolPanelName = keyof typeof TOOL_PANELS;
