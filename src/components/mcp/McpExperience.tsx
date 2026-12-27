"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Clapperboard, Compass, Copy, FileText, Flame, GitBranch, ImageIcon, Mic, Scissors, type LucideIcon } from "lucide-react";
import { ChatGPTMarkIcon, ClaudeMarkIcon } from "@/components/landing/AssistantIcons";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { VerlabMark } from "@/components/brand/VerlabMark";
import { cn } from "@/lib/utils";

// The MCP page's story: Verlab working inside a chat, then prompts to copy
// straight into Claude or ChatGPT, then how to connect. Shared by the public
// page and the one inside the app, which pass their own connect steps.

export type AssistantId = "claude" | "chatgpt";

export const ASSISTANTS = {
  claude: { label: "Claude", connectorsHref: "https://claude.ai/settings/connectors", tryHref: "https://claude.ai/new?q=", icon: ClaudeMarkIcon },
  chatgpt: { label: "ChatGPT", connectorsHref: "https://chatgpt.com/#settings/Connectors", tryHref: "https://chatgpt.com/?q=", icon: ChatGPTMarkIcon },
} as const;

const PILL = "relative flex h-9 items-center gap-2 rounded-[9px] px-3 text-sm sm:px-4 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50";
const TRACK = "flex w-fit max-w-full items-center overflow-x-auto rounded-[12px] bg-(--vs-track) p-[3px] [scrollbar-width:none]";
const WHITE_PILL = "absolute inset-0 rounded-[9px] bg-white shadow-[0_1px_3px_rgba(12,12,12,0.12)] dark:bg-white/14 dark:shadow-none";

/** The highlighted "Verlab MCP" inside a prompt. */
function McpChip() {
  return (
    <span className="mx-0.5 inline-flex translate-y-[2px] items-center gap-1 rounded-[6px] bg-primary/10 py-px pl-0.5 pr-1.5 font-medium text-primary dark:bg-primary/25 dark:text-[#9db4ff]">
      <VerlabMark className="h-4 w-4" />
      Verlab MCP
    </span>
  );
}

function Prompt({ text }: { text: string }) {
  return (
    <>
      Use <McpChip /> {text}
    </>
  );
}

function PromptButtons({ prompt, assistant }: { prompt: string; assistant: AssistantId }) {
  const [copied, setCopied] = useState(false);
  const { label, tryHref, icon: Icon } = ASSISTANTS[assistant];
  const full = `Use Verlab MCP ${prompt}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access denied -- the prompt stays visible to copy by hand.
    }
  };
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <a href={`${tryHref}${encodeURIComponent(full)}`} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-white px-3 sm:h-9 sm:px-4 text-sm font-medium text-heading shadow-[0_0_0_1px_var(--vs-line-soft),0_1px_2px_rgba(12,12,12,0.05)] outline-none transition-shadow hover:shadow-[0_0_0_1px_var(--vs-line),0_3px_10px_rgba(12,12,12,0.1)] focus-visible:ring-2 focus-visible:ring-primary/50 dark:bg-white/8">
        <Icon className="h-4 w-4" /> Try in {label}
      </a>
      <button type="button" onClick={copy} className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-(--vs-fill) px-3 sm:h-9 sm:px-4 text-sm font-medium text-heading outline-none transition-colors hover:bg-(--vs-fill-hover) focus-visible:ring-2 focus-visible:ring-primary/50">
        {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
        <span aria-live="polite">{copied ? "Copied" : "Copy prompt"}</span>
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The chat that plays by itself
// ---------------------------------------------------------------------------

const SCENES = [
  { ask: "to make a short about two skeletons who got rich", tool: "Generating video", video: "/videos/made/skeleton.mp4", image: "/videos/made/skeleton.jpg" },
  { ask: "to bend this channel's format into a pirate niche", tool: "Bending the niche", video: "/videos/made/pirate.mp4", image: "/videos/made/pirate.jpg" },
  { ask: "to turn this YouTube video into viral clips", tool: "Finding the best moments", video: "", image: "/tools/art/clipping/cops-wide-2.webp" },
];

function ChatDemo({ assistant }: { assistant: AssistantId }) {
  const still = useReducedMotion();
  // Each scene plays in three beats: the question, the tool at work, the result.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => setTick((t) => t + 1), 1500);
    return () => clearInterval(timer);
  }, [still]);
  const beat = still ? 3 : tick % 5;
  const scene = SCENES[Math.floor(tick / 5) % SCENES.length];
  const { label, icon: Icon } = ASSISTANTS[assistant];
  const enter = { initial: { opacity: 0, y: 14, filter: "blur(6px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } };

  return (
    <div aria-hidden className="relative mx-auto h-[250px] w-full max-w-[460px] text-left sm:h-[280px]">
      {/* The light that runs around the window: a turning cone of blue behind a
          1px rim, and the same cone blurred behind it. The 40px margin keeps the
          fade at the foot from cutting the glow. */}
      <div className="absolute -inset-10 [mask-image:linear-gradient(180deg,#000_58%,transparent_86%)]">
        <span className="vs-neon absolute inset-[33px] overflow-hidden rounded-[29px] opacity-55 blur-[14px]" />
        <div className="vs-neon absolute inset-10 overflow-hidden rounded-[22px] p-[1.5px]">
      <div className="relative h-full overflow-hidden rounded-[20.5px] bg-white dark:bg-[#131416]">
        <span className="vs-neon-sheen" />
        <div className="flex items-center gap-2 px-5 pt-4 text-[13px] font-medium text-heading">
          <Icon className="h-4 w-4" /> {label}
        </div>
        <div key={scene.ask} className="flex flex-col gap-3 px-5 pt-3">
          <motion.p {...enter} className="ml-auto max-w-[82%] rounded-[16px] rounded-br-[5px] bg-(--vs-fill) px-3.5 py-2.5 text-[13px] leading-5 text-heading">
            <Prompt text={scene.ask} />
          </motion.p>
          {beat >= 1 && (
            <motion.div {...enter} className="flex items-center gap-2 text-[13px] text-subtle">
              <VerlabMark className={cn("h-5 w-5", beat === 1 && "animate-pulse")} />
              {scene.tool}
              {beat >= 2 && <Check className="h-3.5 w-3.5 text-primary" />}
            </motion.div>
          )}
          {beat >= 2 && (
            <motion.div {...enter} className="relative h-[150px] w-full overflow-hidden rounded-[14px] bg-black">
              <LoopVideo src={scene.video} poster={scene.image} className="absolute inset-0" />
            </motion.div>
          )}
        </div>
      </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

const SHOWCASE: { tab: string; icon: LucideIcon; title: string; prompt: string; image: string; video?: string }[] = [
  { tab: "Make a video", icon: Clapperboard, title: "Shoot a scene", prompt: "to make a vertical 3D animated scene with sound: a woman argues with a man in a dark street at night, tense close-ups, cinematic light, slow push-in.", image: "/videos/hd/story-face.jpg", video: "/videos/video-generator-showcase.mp4" },
  { tab: "Make an image", icon: ImageIcon, title: "Cast a character", prompt: "to generate a photorealistic portrait of a woman in a beige trench coat standing in a bright studio, soft daylight, 9:16, high detail.", image: "/clone-presets/hana.jpg" },
  { tab: "Write a script", icon: FileText, title: "Script a short", prompt: "to write a 45-second TikTok script about the farmer who won a five day race in overalls. Start with the strangest fact, keep every line short, and end on a loop.", image: "/videos/made/farmer.jpg", video: "/videos/made/farmer.mp4" },
];

type Category = "Popular" | "Niches" | "Video" | "Images" | "Scripts & voice" | "Clipping";
const CATEGORIES: { name: Category; icon: LucideIcon }[] = [
  { name: "Popular", icon: Flame },
  { name: "Niches", icon: Compass },
  { name: "Video", icon: Clapperboard },
  { name: "Images", icon: ImageIcon },
  { name: "Scripts & voice", icon: Mic },
  { name: "Clipping", icon: Scissors },
];

const IDEAS: { title: string; text: string; prompt: string; tags: { icon: LucideIcon; label: string }[]; art: string[]; in: Category[] }[] = [
  { title: "Find a niche before it gets crowded", text: "Tell it what you know. It comes back with niches that are growing right now, with real example videos.", prompt: "to find me 3 faceless niches that are blowing up right now. I like history and sport. Show example videos for each.", tags: [{ icon: Compass, label: "Niche Finder" }], art: ["/images/shorts/cavemen.jpg", "/images/shorts/farmer-snow.jpg", "/images/shorts/last-day.jpg"], in: ["Popular", "Niches"] },
  { title: "Bend a winning channel", text: "Paste a competitor. Get its format as a full script playbook for a niche of your own.", prompt: "to analyze this channel and bend its format into 3 new niches, then write the SOP for the best one: [paste the channel link]", tags: [{ icon: GitBranch, label: "Niche Bending" }, { icon: FileText, label: "SOP" }], art: ["/images/shorts/skeleton-office.jpg", "/images/shorts/lobster.jpg"], in: ["Popular", "Niches", "Scripts & voice"] },
  { title: "A 3D story in one message", text: "Describe the scene and get a moving shot with sound, ready for the feed.", prompt: "to make an 8-second vertical 3D animated scene: a woman walks away from an argument at night, the camera follows her face.", tags: [{ icon: Clapperboard, label: "Video Generator" }], art: ["/videos/hd/story-woman.jpg", "/videos/hd/story-face.jpg", "/videos/hd/story-door.jpg"], in: ["Popular", "Video"] },
  { title: "People who do not exist", text: "Photoreal characters you can keep using, then hand straight to the video generator.", prompt: "to generate 3 photorealistic portraits of creators in different rooms, natural light, 9:16. Then animate the best one so they talk to the camera.", tags: [{ icon: ImageIcon, label: "Image Generator" }, { icon: Clapperboard, label: "Video Generator" }], art: ["/clone-presets/kai.jpg", "/clone-presets/sofia.jpg", "/clone-presets/mateo.jpg"], in: ["Popular", "Images", "Video"] },
  { title: "Script it, then say it", text: "A hook, a story and a payoff, read out by a natural voice.", prompt: "to write a 40-second script about the pirate who set his own beard on fire, then turn it into a voiceover with a calm male voice.", tags: [{ icon: FileText, label: "Scriptwriter" }, { icon: Mic, label: "Voiceover" }], art: ["/images/shorts/pirate-devil.jpg", "/images/shorts/diver.jpg"], in: ["Scripts & voice"] },
  { title: "A podcast into a week of clips", text: "The strongest moments of a long video, cut vertical, with hooks and captions.", prompt: "to turn this video into viral clips under 60 seconds and rank them. I own this video: [paste the YouTube link]", tags: [{ icon: Scissors, label: "Clipping" }], art: ["/tools/art/clipping/cops-short-1.webp", "/tools/art/clipping/cops-short-2.webp", "/tools/art/clipping/cops-short-3.webp"], in: ["Popular", "Clipping"] },
];

const MODELS = [
  { name: "Veo 3", logo: "google-color.svg" },
  { name: "Kling 3.0", logo: "kling.svg" },
  { name: "Seedance 2.5", logo: "seedance.webp" },
  { name: "Sora 2", logo: "sora.svg", invert: true },
  { name: "Grok Imagine", logo: "grok.svg", invert: true },
  { name: "Nano Banana", logo: "gemini.svg" },
  { name: "GPT Image 2", logo: "chatgpt.png", invert: true },
];

export function McpExperience({ assistant, onAssistantChange, connect }: { assistant: AssistantId; onAssistantChange: (id: AssistantId) => void; connect: ReactNode }) {
  const [show, setShow] = useState(0);
  const [category, setCategory] = useState<Category>("Popular");
  const { label, connectorsHref, icon: Icon } = ASSISTANTS[assistant];
  const demo = SHOWCASE[show];
  const ideas = IDEAS.filter((idea) => idea.in.includes(category));

  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <section className="flex flex-col items-center pt-6 text-center sm:pt-8">
        <div role="tablist" aria-label="Choose your assistant" className={TRACK}>
          {(Object.keys(ASSISTANTS) as AssistantId[]).map((id) => {
            const item = ASSISTANTS[id];
            return (
              <button key={id} type="button" role="tab" aria-selected={id === assistant} onClick={() => onAssistantChange(id)} className={cn(PILL, id === assistant ? "text-heading" : "text-subtle hover:text-heading")}>
                {id === assistant && <motion.span layoutId="mcp-assistant" transition={{ type: "spring", stiffness: 500, damping: 38 }} className={WHITE_PILL} />}
                <item.icon className="relative h-4 w-4" />
                <span className="relative">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 w-full">
          <ChatDemo assistant={assistant} />
        </div>

        <h1 className="mt-5 max-w-[860px] text-balance text-[34px] font-semibold leading-[1.12] tracking-[-0.045em] text-heading sm:text-[56px]">
          Generate videos and images in{" "}
          <span className="whitespace-nowrap">
            <span className="relative mr-1 inline-block h-[0.95em] w-[0.95em] rounded-[0.22em] align-[-0.13em] bg-white shadow-[0_0_0_1px_rgba(12,12,12,0.06),0_2px_6px_rgba(12,12,12,0.08)]">
              <Icon className={cn("absolute inset-0 m-auto h-[0.6em] w-[0.6em]", assistant === "chatgpt" && "text-black")} />
            </span>{" "}
            {label}
          </span>{" "}
          with{" "}
          <span className="whitespace-nowrap">
            <VerlabMark className="mr-1 inline-block h-[0.95em] w-[0.95em] align-[-0.13em]" /> Verlab
          </span>
        </h1>
        <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center">
          <a href={connectorsHref} target="_blank" rel="noopener noreferrer" className="vs-btn h-12 pl-1.5 pr-6 text-base">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-white text-black">
              <Icon className="h-5 w-5" />
            </span>
            Add Verlab to {label}
          </a>
          <a href="#connect" className="flex h-12 items-center justify-center rounded-[12px] px-6 text-base font-medium text-heading shadow-[inset_0_0_0_1px_var(--vs-line)] outline-none transition-colors hover:bg-(--vs-fill) focus-visible:ring-2 focus-visible:ring-primary/50">
            How to connect
          </a>
        </div>
      </section>

      <section className="mt-14 flex flex-col items-center sm:mt-20">
        <div role="tablist" aria-label="Examples" className={TRACK}>
          {SHOWCASE.map((item, i) => (
            <button key={item.tab} type="button" role="tab" aria-selected={i === show} onClick={() => setShow(i)} className={cn(PILL, "shrink-0", i === show ? "text-heading" : "text-subtle hover:text-heading")}>
              {i === show && <motion.span layoutId="mcp-show" transition={{ type: "spring", stiffness: 500, damping: 38 }} className={WHITE_PILL} />}
              <item.icon className="relative h-4 w-4" />
              <span className="relative">{item.tab}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 grid w-full gap-5 rounded-[24px] bg-(--vs-panel) p-2 shadow-[0_0_0_1px_var(--vs-line-soft),0_30px_60px_-40px_rgba(12,12,12,0.25)] lg:grid-cols-[1.55fr_1fr]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[17px] bg-black lg:aspect-[1.42]">
            <AnimatePresence initial={false}>
              <motion.div key={demo.image} initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute inset-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- blurred backdrop */}
                <img src={demo.image} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl" />
                <span className="absolute left-1/2 top-1/2 aspect-[9/16] h-[90%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[18px] shadow-[0_0_0_1px_rgba(255,255,255,0.18),0_30px_60px_-16px_rgba(0,0,0,0.7)]">
                  {demo.video ? <LoopVideo src={demo.video} poster={demo.image} className="absolute inset-0" /> : <Image src={demo.image} alt="" fill sizes="300px" className="object-cover" />}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="flex flex-col p-3 lg:py-5 lg:pr-6">
            <h2 className="text-xl font-semibold tracking-[-0.03em] text-heading">{demo.title}</h2>
            <p className="mb-8 mt-3 text-[15px] leading-6 text-body">
              <Prompt text={demo.prompt} />
            </p>
            <div className="mt-auto">
              <PromptButtons key={demo.title} prompt={demo.prompt} assistant={assistant} />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-20 grid gap-8 lg:mt-28 lg:grid-cols-[230px_1fr] lg:gap-16">
        <div className="min-w-0 lg:sticky lg:top-[calc(var(--app-nav-h,64px)+28px)] lg:self-start">
          <h2 className="text-[26px] font-semibold leading-[1.15] tracking-[-0.04em] text-heading">Discover what you can create</h2>
          <ul className="-mx-4 mt-5 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0">
            {CATEGORIES.map((item) => {
              const on = item.name === category;
              return (
                <li key={item.name}>
                  <button type="button" aria-pressed={on} onClick={() => setCategory(item.name)} className={cn("flex h-10 items-center gap-2.5 whitespace-nowrap rounded-[10px] pr-3 text-[15px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50", on ? "text-primary dark:text-[#9db4ff]" : "text-body hover:text-heading")}>
                    <span className={cn("flex h-7 w-7 items-center justify-center rounded-[9px]", on ? "vs-btn p-0!" : "bg-(--vs-fill)")}>
                      <item.icon className="h-4 w-4" />
                    </span>
                    {item.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex min-h-[560px] min-w-0 flex-col gap-12 sm:gap-10">
          {ideas.map((idea) => (
            <article key={idea.title} className="grid gap-5 md:grid-cols-[1.25fr_1fr] md:gap-8">
              <div className="flex h-[240px] min-w-0 gap-0.5 sm:h-[270px] overflow-hidden rounded-[20px] bg-(--vs-fill)">
                {idea.art.map((src) => (
                  <span key={src} className="group/art relative min-w-0 flex-1 overflow-hidden">
                    <Image src={src} alt="" fill sizes="260px" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover/art:scale-105" />
                  </span>
                ))}
              </div>
              <div className="flex flex-col">
                <h3 className="text-xl font-semibold leading-7 tracking-[-0.03em] text-heading">{idea.title}</h3>
                <p className="mt-2 text-[15px] leading-6 text-body">{idea.text}</p>
                <div className="mb-6 mt-4 flex flex-wrap gap-1.5">
                  {idea.tags.map((tag) => (
                    <span key={tag.label} className="flex h-7 items-center gap-1.5 rounded-[8px] bg-(--vs-panel) px-2.5 text-xs font-medium text-body shadow-[0_0_0_1px_var(--vs-line-soft)]">
                      <tag.icon className="h-3.5 w-3.5" /> {tag.label}
                    </span>
                  ))}
                </div>
                <div className="mt-auto">
                  <PromptButtons prompt={idea.prompt} assistant={assistant} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-20 text-center lg:mt-28">
        <h2 className="text-[30px] font-semibold tracking-[-0.045em] text-heading sm:text-[42px]">Every model, one connector</h2>
        <ul className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          {MODELS.map((model) => (
            <li key={model.name} className="flex h-12 items-center gap-2.5 rounded-2xl bg-(--vs-panel) pl-2 pr-4 text-[14px] sm:h-14 sm:gap-3 sm:pl-2.5 sm:pr-5 sm:text-[15px] font-medium text-heading shadow-[0_0_0_1px_var(--vs-line-soft),0_6px_16px_-10px_rgba(12,12,12,0.2)]">
              <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-(--vs-fill)">
                {/* eslint-disable-next-line @next/next/no-img-element -- static logo */}
                <img src={`/logos/ai/${model.logo}`} alt="" className={cn("h-5 w-5 object-contain", model.invert && "dark:invert")} />
              </span>
              {model.name}
            </li>
          ))}
        </ul>
      </section>

      <section id="connect" className="mt-20 scroll-mt-24 lg:mt-28">
        <h2 className="text-center text-[30px] font-semibold tracking-[-0.045em] text-heading sm:text-[42px]">How to connect</h2>
        <p className="mt-2 text-center text-base text-subtle">Setup takes about a minute.</p>
        <div className="mt-8">{connect}</div>
      </section>
    </div>
  );
}
