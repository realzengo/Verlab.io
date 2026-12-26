"use client";

import { NeonEdge } from "@/components/ui/NeonEdge";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import Link from "next/link";

// Dotted world-map fragments flanking the heading. One character per grid cell,
// "o" = dot; each cluster renders at a fixed CSS pitch (see DotCluster).
const LEFT_MAP = [
  ".....oo......oooo.",
  ".....ooo.....oooo.",
  ".....oooooo....oo.",
  "....oooo.o..oo....",
  "....ooo..o..o.....",
  ".....oo.oooo..oo..",
  "...oooo..o....oo..",
  ".....o...ooooooo..",
  "....oo....oooooo..",
  ".....oo...oooooo..",
  "..........oooooo..",
  ".........ooooooo..",
  ".oo.....ooo...oooo",
  ".o..oo..oooo..ooo.",
  ".ooooo...oo...oo..",
  "oooooo...oo...oo..",
  ".ooo..........oo..",
  "...o..............",
  "...oooo...........",
  "....ooooo.........",
  ".....oo...........",
  "......oo..........",
  "......oo..........",
];

const RIGHT_MAP = [
  "...............o......",
  "............ooooo.....",
  "............o.ooo.....",
  "......o.......ooooo...",
  "...oo.o.o....ooo..oo..",
  "oooooooooo...ooo..ooo.",
  "ooooooo..o........oooo",
  ".ooo...............o.o",
  "..o..o......oo.....o..",
  "..oooooo...ooooo......",
  "..o..o.ooooooooo......",
  ".....o.ooooo.o........",
  "...oo..ooooo..........",
  "oo.o...ooooo..........",
  "oo...oooooooooooo.....",
  "ooo..oooooooooooo.....",
  "o.o.........oo........",
  "............o.........",
];

function DotCluster({ rows, pitch, className }: { rows: string[]; pitch: number; className?: string }) {
  const cols = rows[0].length;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${cols} ${rows.length}`}
      width={cols * pitch}
      height={rows.length * pitch}
      className={className}
    >
      {rows.flatMap((row, r) =>
        [...row].map((cell, c) =>
          cell === "o" ? <circle key={`${r}-${c}`} cx={c + 0.5} cy={r + 0.5} r={0.25} fill="#dfe1ea" /> : null,
        ),
      )}
    </svg>
  );
}

function Star() {
  return (
    <svg aria-hidden viewBox="0.49 0 19.02 18.09" className="h-[13.8px] w-[14.5px]">
      <polygon
        points="10,0 12.25,6.91 19.51,6.91 13.63,11.18 15.88,18.09 10,13.82 4.12,18.09 6.37,11.18 0.49,6.91 7.75,6.91"
        fill="#eab308"
      />
    </svg>
  );
}

export function Hero() {
  return (
    <>
    {/* The White Frame: outermost layer matches the page background and gives the
        hero a uniform margin on every side. */}
    <div className="bg-white px-0 py-3 sm:p-3">
      <section
        className="relative isolate flex flex-col overflow-hidden rounded-none sm:rounded-2xl"
      >
        {/* Map fragments: desktop only, top edge 3px above the rating pill (the
            content starts at md:pt-40). Scaled down at xl so the right cluster
            keeps clear of the heading's first line on 1280px screens. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[157px] hidden xl:block">
          <DotCluster
            rows={LEFT_MAP}
            pitch={10.3}
            className="absolute left-16 top-0 origin-top-left scale-[0.8] min-[1440px]:scale-100"
          />
          <DotCluster
            rows={RIGHT_MAP}
            pitch={10}
            className="absolute right-[51px] top-0 origin-top-right scale-[0.8] min-[1440px]:scale-100"
          />
        </div>

        {/* Content layer: sits above the map fragments. Sized by its content,
            not the viewport: a 100vh hero with a capped pull-up left anything
            from 28px to 900px of white between the CTA and the preview
            depending on screen height. */}
        <div
          className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-24 text-center sm:px-6 sm:pt-32 lg:px-8 md:pt-40"
          style={{ fontFamily: '"Inter", -apple-system, system-ui, sans-serif' }}
        >
          <div className="inline-flex h-8 items-center gap-3 rounded-full bg-[#f5f6fa] px-3 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.05)] text-[12px] font-medium text-[#0f172a]">
            <span className="inline-flex gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} />
              ))}
            </span>
            100k+ users worldwide
          </div>

          <h1 className="mt-[22px] text-[clamp(26px,8.2vw,40px)] font-semibold leading-[1.04] tracking-[-0.05em] text-[#0c0c0c] sm:text-[60px] sm:leading-[0.98] lg:text-[80px]">
            <span className="whitespace-nowrap">
              Build a Non-Competitive
            </span>
            <br />
            Faceless Page
          </h1>

          <p className="mt-[22px] max-w-xs text-[15px] leading-[1.6] text-[#686c76] sm:hidden">
            Everything you need to grow and profit.
          </p>
          <p className="mt-[22px] hidden max-w-[460px] text-lg leading-[1.5] text-balance text-[#686c76] sm:block">
            Everything you need to make money with social media, all in one place.
          </p>

          <div className="relative z-20 mt-8 flex justify-center gap-3 sm:mt-9">
            <Link href="/pricing" className="vs-btn h-14 px-9 text-lg sm:h-16 sm:px-11 sm:text-xl">
              Get Started
            </Link>
          </div>

        </div>
      </section>
    </div>

    {/* Product preview: the Verlab film, light running round its edge. */}
    <div className="relative z-20 mx-auto mt-10 w-full max-w-[1240px] px-3 sm:mt-14 sm:px-6">
      <div className="relative">
        <video
          src="/videos/hd/hero.mp4"
          poster="/videos/hd/hero.jpg"
          autoPlay
          loop
          muted
          playsInline
          controlsList="nodownload noremoteplayback"
          disablePictureInPicture
          onContextMenu={(event) => event.preventDefault()}
          className="block aspect-video w-full rounded-[18px] bg-white sm:rounded-[26px]"
        />
        <NeonEdge className="[--edge-r:18px] sm:[--edge-r:26px]" />
      </div>
    </div>
    </>
  );
}
