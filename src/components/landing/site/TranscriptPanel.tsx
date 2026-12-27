"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download } from "lucide-react";
import { cn } from "@/lib/utils";

// The first 26 seconds of the short that plays beside them, word for word.
const LINES: [number, string][] = [
  [0, "Lawyer vs. electrician. Who makes more money over 20 years?"],
  [3.2, "Both start at 18."],
  [4.5, "The electrician jumps straight into a trade apprenticeship, earning $40,000 a year while learning on the job."],
  [9.5, "The lawyer spends 7 years in school with no income."],
  [12.8, "He graduates at 25 with $200,000 in student debt."],
  [16.3, "The electrician is now licensed, pulling in $85,000 a year."],
  [20, "With overtime and side jobs, he earns $1.8 million over 20 years."],
];

const stamp = (seconds: number) => `0:${String(Math.floor(seconds)).padStart(2, "0")}`;

/** A short playing, and its transcript following the voice line by line. */
export function TranscriptPanel() {
  const video = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = video.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const read = () => {
      setNow(Math.max(0, LINES.findLastIndex(([start]) => start <= el.currentTime)));
      setProgress(el.duration ? el.currentTime / el.duration : 0);
      frame = requestAnimationFrame(read);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) {
        el.play().catch(() => {});
        frame = requestAnimationFrame(read);
      } else el.pause();
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="grid h-full grid-cols-[112px_1fr] sm:grid-cols-[318px_1fr]">
      <div className="p-3 pr-0 sm:border-r sm:border-[#e8ecf3] sm:p-7">
        <span className="relative block aspect-[9/16] overflow-hidden rounded-[14px] bg-[#5b3aa8] sm:rounded-[20px]">
          <video ref={video} src="/videos/tour/money.mp4" poster="/videos/tour/money.jpg" muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1} className="h-full w-full object-cover" />
          <span className="absolute inset-x-3 bottom-3 h-1 overflow-hidden rounded-full bg-white/35 sm:inset-x-4 sm:bottom-4">
            <span className="block h-full origin-left rounded-full bg-white" style={{ transform: `scaleX(${progress})` }} />
          </span>
        </span>
      </div>
      <div className="min-w-0 p-3 sm:px-9 sm:pt-7">
        <div className="flex items-center gap-2 text-[13px] font-medium text-[#0a0b0d]">
          <p className="mr-auto text-[17px] font-semibold tracking-[-0.03em] sm:text-[19px]">Transcript</p>
          {[
            { name: "Copy", Icon: Copy },
            { name: "Export", Icon: Download },
          ].map(({ name, Icon }) => (
            <span key={name} className="hidden h-9 items-center gap-2 rounded-[10px] px-3 shadow-[inset_0_0_0_1px_#e2e7ef] sm:flex">
              <Icon className="h-3.5 w-3.5" /> {name}
            </span>
          ))}
        </div>
        <ol className="mt-2 sm:mt-4">
          {LINES.map(([start, line], i) => (
            <li
              key={start}
              className={cn(
                "flex gap-3 rounded-[12px] px-2.5 py-2 text-[13px] leading-[1.45] transition-colors duration-300 sm:gap-5 sm:px-4 sm:py-[11px] sm:text-[17px] sm:leading-[1.5]",
                i === now ? "bg-[#eaf2ff] text-[#0a0b0d]" : i < now ? "text-[#0a0b0d]" : "text-[#8a93a3]",
              )}
            >
              <span className={cn("w-8 shrink-0 tabular-nums sm:w-10", i === now ? "font-medium text-[#0b5ed6]" : "text-[#8a93a3]")}>{stamp(start)}</span>
              {line}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
