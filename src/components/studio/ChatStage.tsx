"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUp, Check, Plus } from "lucide-react";
import { VerlabMark } from "@/components/brand/VerlabMark";
import { ChatGPTMarkIcon, ClaudeMarkIcon } from "@/components/landing/AssistantIcons";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { cn } from "@/lib/utils";

// One message in, three finished shorts out: a chat window that plays the
// whole job. The clips are the owner's own shorts, shown at their full size.

const CHATS = [
  {
    name: "Claude",
    icon: ClaudeMarkIcon,
    ask: "Use Verlab to make 3 history shorts: Blackbeard, the baboon soldier and the man with no shadow.",
    clips: [
      { file: "pirate", title: "Blackbeard" },
      { file: "baboon", title: "The baboon soldier" },
      { file: "no-shadow", title: "No shadow" },
    ],
  },
  {
    name: "ChatGPT",
    icon: ChatGPTMarkIcon,
    ask: "Use Verlab to make 3 shorts: a farmer who never slept, a talking lobster and two rich skeletons.",
    clips: [
      { file: "farmer", title: "The farmer" },
      { file: "lobster", title: "The lobster" },
      { file: "skeleton", title: "Rich skeletons" },
    ],
  },
];
const JOBS = ["Writing the scripts", "Recording the voices", "Making the videos"];

// Beats: 0 the question types in, 1-3 one job each, 4-6 one clip each, 7 done.
const BEATS = [2100, 900, 900, 1100, 450, 450, 700, 6500];
const DONE = BEATS.length - 1;
const EASE = [0.16, 1, 0.3, 1] as const;

export function ChatStage() {
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { amount: 0.25 });
  const still = useReducedMotion();
  const [{ chat, beat }, setState] = useState({ chat: 0, beat: 0 });
  const now = still ? DONE : beat;
  const { name, ask, clips } = CHATS[chat];

  useEffect(() => {
    if (!inView || still) return;
    const timer = setTimeout(
      () => setState((s) => (s.beat < DONE ? { ...s, beat: s.beat + 1 } : { chat: (s.chat + 1) % CHATS.length, beat: 0 })),
      BEATS[beat]
    );
    return () => clearTimeout(timer);
  }, [inView, still, chat, beat]);

  return (
    <div ref={stage} className="overflow-hidden rounded-[20px] bg-(--vs-panel) shadow-[0_0_0_1px_var(--vs-line-soft),0_40px_80px_-48px_rgba(12,18,32,0.4)] sm:rounded-[26px]">
      {/* Which chat it runs in: the same thing works in both. */}
      <div role="group" aria-label="Choose the chat" className="flex gap-1 border-b border-(--vs-line-soft) p-2 sm:p-2.5">
        {CHATS.map((item, i) => (
          <button key={item.name} type="button" aria-pressed={i === chat} onClick={() => setState({ chat: i, beat: 0 })} className="vs-pill-tab flex items-center gap-2">
            <item.icon className="h-4 w-4" /> {item.name}
          </button>
        ))}
      </div>

      <div key={name} aria-hidden className="grid lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1fr)]">
        <div className="flex flex-col p-4 sm:p-7">
          <p className="ml-auto max-w-[94%] rounded-[20px] rounded-br-[6px] bg-(--vs-grey) px-4 py-3 text-[15px] leading-6 text-heading sm:max-w-[88%] sm:text-[16px]">
            {ask.split(" ").map((word, i) => (
              <motion.span key={i} initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.075, duration: 0.18 }}>
                {word === "Verlab" ? <b className="font-semibold text-[#1b7aeb] dark:text-[#6cb2ff]">Verlab</b> : word}{" "}
              </motion.span>
            ))}
          </p>

          <div className={cn("mt-6 flex items-center gap-2.5 text-[15px] font-semibold text-heading transition-opacity duration-500 sm:mt-8 sm:text-[16px]", now < 1 && "opacity-35")}>
            <VerlabMark className="h-7 w-7" />
            {now < DONE ? "Verlab is on it" : "Your 3 videos are ready"}
          </div>
          <ul className="mt-4 flex flex-col gap-3">
            {JOBS.map((job, i) => {
              const done = i < 2 ? now > i + 1 : now >= DONE;
              return (
                <li key={job} className={cn("flex items-center gap-3 text-[15px] leading-6 transition-[opacity,color] duration-500", now < i + 1 ? "opacity-35" : done ? "text-body" : "text-heading")}>
                  <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-300", done ? "bg-[#1f7df0] text-white" : now < i + 1 ? "shadow-[inset_0_0_0_2px_var(--vs-line)]" : "vs-spin-ring")}>
                    {done && <Check className="h-3 w-3" strokeWidth={3.5} />}
                  </span>
                  {job}
                </li>
              );
            })}
          </ul>

          <div className="mt-auto hidden pt-10 lg:block">
            <div className="flex h-[54px] items-center gap-3 rounded-[18px] pl-3 pr-2 text-[15px] text-subtle shadow-[inset_0_0_0_1px_var(--vs-line)]">
              <Plus className="h-5 w-5" />
              <span className="flex-1">Reply to {name}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-(--vs-grey) text-heading">
                <ArrowUp className="h-[18px] w-[18px]" />
              </span>
            </div>
          </div>
        </div>

        {/* The three shorts, each opening from the bottom as it lands. */}
        <div className="grid grid-cols-3 gap-2 p-3 pt-0 sm:gap-3 sm:p-4 lg:pl-0 lg:pt-4">
          {clips.map((clip, i) => (
            <figure key={clip.file} className="min-w-0">
              <div className={cn("relative aspect-[9/16] overflow-hidden rounded-[12px] bg-(--vs-grey) sm:rounded-[16px]", now === 3 + i && "vs-shimmer")}>
                <motion.div
                  initial={still ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
                  animate={{ clipPath: now >= 4 + i ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)" }}
                  transition={{ duration: 0.85, ease: EASE }}
                  className="absolute inset-0"
                >
                  <LoopVideo src={`/videos/made/${clip.file}.mp4`} poster={`/videos/made/${clip.file}.jpg`} />
                </motion.div>
              </div>
              <figcaption className={cn("truncate px-0.5 pt-2 text-[12px] font-medium text-heading transition-opacity duration-500 sm:text-[14px]", now < 4 + i && "opacity-0")}>{clip.title}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <p className="sr-only">
        {name}: {ask} Verlab writes the scripts, records the voices and makes the three videos in the chat.
      </p>
    </div>
  );
}
