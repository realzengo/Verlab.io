"use client";

import Image from "next/image";
import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowDown, ArrowRight, BadgeCheck, Images, Wand2 } from "lucide-react";
import { StarTunnel } from "@/components/studio/StarTunnel";
import { cn } from "@/lib/utils";

const SPRING = { stiffness: 90, damping: 18, mass: 0.6 };

/** A solid card hanging in the corridor. The nearer it is (`depth`), the more it moves with the pointer. */
function Card({ x, y, turn, depth, className, children }: { x: MotionValue<number>; y: MotionValue<number>; turn: number; depth: number; className?: string; children: ReactNode }) {
  const moveX = useTransform(x, (v) => v * -depth);
  const moveY = useTransform(y, (v) => v * -depth);
  const rotateY = useTransform(x, (v) => turn + v * 5);
  const rotateX = useTransform(y, (v) => 3 - v * 5);
  return (
    <motion.div style={{ x: moveX, y: moveY, rotateX, rotateY, transformPerspective: 1100 }} className={cn("absolute w-[292px] rounded-[20px] bg-[#0a0d17] p-3.5 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.13),inset_0_1px_0_rgba(255,255,255,0.22),0_40px_70px_-20px_rgba(0,0,0,0.85)]", className)}>
      {children}
    </motion.div>
  );
}

function CardHead({ icon, children, note }: { icon: ReactNode; children: ReactNode; note?: string }) {
  return (
    <div className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em]">
      <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/10 [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {note && <span className="rounded-[7px] bg-(--vs-brand) px-2 py-1 text-[11px] leading-none">{note}</span>}
    </div>
  );
}

function Channel({ avatar, name, subs, thumbs, lit }: { avatar: string; name: string; subs: string; thumbs: string[]; lit?: boolean }) {
  return (
    <div className={cn("rounded-[14px] p-2.5", lit ? "bg-[#1235c4]" : "bg-white/[0.07]")}>
      <div className="flex items-center gap-2">
        <Image src={avatar} alt="" width={56} height={56} className="h-7 w-7 rounded-full object-cover" />
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{name}</span>
        <span className="text-xs text-white/65">{subs}</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {thumbs.map((src) => (
          <span key={src} className="relative block aspect-video overflow-hidden rounded-[8px]">
            <Image src={src} alt="" fill sizes="260px" className="object-cover" />
          </span>
        ))}
      </div>
    </div>
  );
}

const CLIPS = [["/zex2d-video-1.png", "1M"], ["/zex2d-video-2.png", "1.3M"], ["/zex2d-video-3.png", "2M"]];

/** "Clone what works": a flight down a grid corridor in the stars, the tools hanging at its sides. */
export function CloneBanner({ href, cta = "Get Started" }: { href: string; cta?: string }) {
  const still = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, SPRING);
  const y = useSpring(pointerY, SPRING);
  const follow = (event: PointerEvent<HTMLElement>) => {
    if (still || event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - box.left) / box.width) * 2 - 1);
    pointerY.set(((event.clientY - box.top) / box.height) * 2 - 1);
  };
  const rest = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <section onPointerMove={follow} onPointerLeave={rest} className="relative isolate h-[520px] overflow-hidden rounded-[24px] bg-[#04061a] sm:h-[560px]">
      <StarTunnel className="-z-10" />
      <span aria-hidden className="vs-inset-lit" />

      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-5 text-center">
        <h2 className="vs-title text-[56px] leading-[0.88] text-white sm:text-[88px] lg:text-[clamp(64px,6.7vw,104px)]">
          Clone
          <br />
          what works
        </h2>
        <p className="mt-5 max-w-[400px] text-balance text-base leading-6 text-white/80 sm:text-[17px]">The all-in-one studio for reverse-engineering and cloning winning video niches.</p>
        <Link href={href} className="group mt-7 flex h-14 items-center gap-4 rounded-[16px] bg-white pl-6 pr-2 text-base font-semibold text-[#0c0c0c] outline-none transition-transform duration-200 hover:scale-[1.02] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#04061a] active:scale-[0.98]">
          {cta}
          <span className="flex h-10 w-10 items-center justify-center rounded-[11px] bg-(--vs-brand) text-white">
            <ArrowRight className="h-[18px] w-[18px] transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 hidden lg:block">
        <div className="absolute inset-y-0 left-0 origin-left scale-[0.76] xl:scale-90 2xl:scale-100">
          <Card x={x} y={y} turn={14} depth={18} className="left-10 top-1/2 -mt-[186px] xl:left-12">
            <CardHead icon={<Wand2 />}>Niche Bending</CardHead>
            <p className="mb-1.5 mt-3.5 text-xs font-medium text-white/65">The niche that works</p>
            <Channel avatar="/niche-avatar.png" name="Primate Economics" subs="485K" thumbs={["/niche-thumb-1.png", "/niche-thumb-2.png"]} />
            <span className="relative z-10 mx-auto -my-2.5 flex h-8 w-8 items-center justify-center rounded-[10px] bg-white text-[#0c0c0c]">
              <ArrowDown className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <Channel lit avatar="/bend-avatar.png" name="Apesthetic" subs="169K" thumbs={["/bend-thumb-1.png", "/bend-thumb-2.png"]} />
          </Card>
        </div>
        <div className="absolute inset-y-0 right-0 origin-right scale-[0.76] xl:scale-90 2xl:scale-100">
          <Card x={x} y={y} turn={-14} depth={26} className="right-8 top-1/2 -mt-[246px]">
            <div className="flex items-center gap-2.5">
              <Image src="/zex2d-avatar.jpeg" alt="" width={72} height={72} className="h-9 w-9 rounded-full object-cover" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[15px] font-semibold leading-5">
                  zex2d <BadgeCheck className="h-4 w-4 fill-[#1d9bf0] text-[#0a0d17]" />
                </span>
                <span className="block text-xs text-white/65">30M views</span>
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {CLIPS.map(([src, views]) => (
                <span key={src} className="relative block aspect-[3/4] overflow-hidden rounded-[10px]">
                  <Image src={src} alt="" fill sizes="180px" className="object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.85),transparent)] px-2 pb-1.5 pt-5 text-[11px] font-semibold leading-none">{views}</span>
                </span>
              ))}
            </div>
          </Card>
          <Card x={x} y={y} turn={-14} depth={12} className="right-16 top-1/2 mt-[4px] xl:right-20">
            <CardHead icon={<Images />} note="Ready">Text to Image</CardHead>
            <p className="mt-3 truncate rounded-[10px] bg-white/[0.07] px-3 py-2.5 text-xs text-white/80">An astronaut crossing red dunes on a horse</p>
            <span className="relative mt-2 block aspect-[16/8.4] overflow-hidden rounded-[12px]">
              <Image src="/images/models/grok-imagine.jpg" alt="" fill sizes="540px" className="object-cover" />
            </span>
          </Card>
        </div>
      </div>
    </section>
  );
}
