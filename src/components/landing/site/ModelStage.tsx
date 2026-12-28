"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUp } from "lucide-react";
import { LoopVideo } from "@/components/studio/LoopVideo";
import { cn } from "@/lib/utils";

// Three real answers to the same prompt, made in Verlab.
const WORDS = "A wild brown bear dancing with a dog in the forest".split(" ");
const MODELS = [
  { name: "Seedance 2", logo: "/logos/ai/seedance.webp", film: "bear-seedance" },
  { name: "Veo 3", logo: "/logos/ai/google-color.svg", film: "bear-veo" },
  { name: "Sora 2", logo: "/logos/ai/sora.svg", film: "bear-sora", white: true },
];
const WORD = 95;
const SEND = WORDS.length + 3;
const MADE = SEND + 3;
const HOLD = 5200;

/** The prompt box with a film for each model. The sentence writes itself once,
 * the films open out, then the models take turns until a visitor picks one. */
export function ModelStage() {
  const box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [model, setModel] = useState(0);
  const [picked, setPicked] = useState(false);
  const [visible, setVisible] = useState(false);
  const made = step >= MADE;

  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || (made && picked)) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (made && calm) return;
    const timer = setTimeout(
      () => {
        if (made) setModel((n) => (n + 1) % MODELS.length);
        else setStep((n) => (calm ? MADE : n + 1));
      },
      made ? HOLD : WORD
    );
    return () => clearTimeout(timer);
  }, [visible, made, picked, step, model]);

  const pick = (i: number) => {
    setModel(i);
    setPicked(true);
    setStep(MADE);
  };

  return (
    <div ref={box} data-made={made} className="relative mt-8 px-4 sm:mt-14">
      <span aria-hidden className="st-films-light -z-10" />
      <div aria-hidden className="st-films">
        <div className="st-films-ring">
          {MODELS.map((item, i) => (
            <span key={item.film} data-spot={(i - model + MODELS.length) % MODELS.length} className="st-take">
              <LoopVideo src={`/videos/models/${item.film}.mp4`} poster={`/videos/models/${item.film}.jpg`} />
            </span>
          ))}
        </div>
      </div>

      <div className="st-ask mx-auto -mt-[84px] max-w-[560px] p-2 sm:-mt-[96px]">
        <div className="flex items-center gap-3 py-2 pl-3 pr-1.5 sm:pl-4">
          <p className="min-w-0 flex-1 text-pretty text-[15px] font-medium leading-[1.4] text-white sm:text-[17px]">
            {WORDS.map((word, i) => (
              <span key={i} data-in={step > i} className="st-ask-word">
                {word}{" "}
              </span>
            ))}
          </p>
          <span aria-hidden data-down={step >= SEND && !made} className="st-ask-send flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(180deg,#2a93ff,#0b5ed6)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]">
            <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
          </span>
        </div>
        <div role="group" aria-label="AI model" className="relative mt-1 grid grid-cols-3 rounded-[16px] bg-black/35">
          <span aria-hidden className="st-ask-thumb" style={{ transform: `translateX(${model * 100}%)` }} />
          {MODELS.map((item, i) => (
            <button key={item.name} type="button" aria-pressed={i === model} onClick={() => pick(i)} className="st-ask-model flex h-12 items-center justify-center gap-2 whitespace-nowrap text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-[15px]">
              <Image src={item.logo} alt="" width={40} height={40} className={cn("h-[18px] w-[18px] object-contain sm:h-5 sm:w-5", item.white && "brightness-0 invert")} />
              {item.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
