"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

// Real pages of the app, their left part only: the rest of the screen is outside the panel.
const PAGES = ["video", "tools", "niches", "image", "clone"];
const STAY_MS = 6000;

// Three flat waves, back to front. Each holds the same swell twice, so sliding
// it by half its width comes back to where it began.
const WAVES = [100, 88, 77];
const SWELL = [58, 44, 34].map((h) => `M0 ${h}C150 ${-h / 3} 200 ${-h / 3} 300 ${h}S500 ${h * 2.3} 600 ${h}S800 ${-h / 3} 900 ${h}S1100 ${h * 2.3} 1200 ${h}V400H0Z`);

/**
 * The left half of the sign-in page: the upper corner of a laptop, seen from
 * close up, with the app's pages melting into each other on its screen. Rings
 * spread behind it and flat waves roll in front. The styles are `.auth-stage` in globals.css.
 */
export function AuthShowcasePanel() {
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => !document.hidden && setTurn((n) => n + 1), STAY_MS);
    return () => clearInterval(timer);
  }, []);

  const now = turn % PAGES.length;
  const before = turn > 0 ? (now + PAGES.length - 1) % PAGES.length : -1;
  // The page that arrives fades in over the one that leaves, which stays solid
  // below it, so the screen never goes pale in between.
  const state = (i: number) => (i === now ? (turn > 0 ? "in" : "still") : i === before ? "out" : "off");
  const picture = (page: string) => (
    <Image src={`/images/auth/screen-${page}.webp`} alt="" width={1710} height={1500} quality={90} sizes="50vw" draggable={false} className="h-full w-auto max-w-none" />
  );

  return (
    <div className="auth-stage relative isolate h-full overflow-hidden rounded-[24px]">
      <div aria-hidden className="auth-rings absolute -z-20">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute left-[10%] top-[10%] w-[140%] rounded-[34px] bg-[linear-gradient(135deg,#eef1f6,#9aa3b2_30%,#c9cfd9)] p-[3px] shadow-[0_40px_90px_-10px_rgba(2,10,60,0.6)]">
          <div className="rounded-[31px] bg-[#08090c] p-[15px]">
            <div className="relative overflow-hidden rounded-[17px] bg-white">
              <div className="relative z-10 flex h-[30px] items-center gap-2 border-b border-black/6 bg-[#f3f4f6] pl-4">
                <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                <span className="absolute left-1/2 top-0 h-[24px] w-[15%] -translate-x-1/2 rounded-b-[11px] bg-[#08090c]" />
              </div>
              <div className="relative aspect-[16/10] overflow-hidden">
                {PAGES.map((page, i) => (
                  <div key={page} data-state={state(i)} className="auth-page absolute inset-0">
                    {picture(page)}
                  </div>
                ))}
                {/* The app's own bar is on every page: it holds still while the page under it changes. */}
                {PAGES.map((page, i) => (
                  <div key={`${page}-bar`} data-state={state(i)} className="auth-page auth-page-bar absolute inset-0">
                    {picture(page)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden className="auth-sea absolute inset-x-0 bottom-0">
        {WAVES.map((height, i) => (
          <svg key={height} viewBox="0 0 1200 400" preserveAspectRatio="none" className="auth-wave" style={{ height: `${height}%` }}>
            <path d={SWELL[i]} />
          </svg>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-8 bottom-9 xl:inset-x-10 xl:bottom-10">
        <h2 className="vs-title max-w-[620px] text-balance text-[44px] leading-[0.94] text-white xl:text-[60px] [@media(max-height:760px)]:text-[40px]!">
          Find the niche.
          <br />
          Make the video.
        </h2>
        <p className="mt-4 max-w-[460px] text-balance text-base leading-6 text-white/80 xl:text-[17px] [@media(max-height:760px)]:hidden">Niches, scripts, voices, clips and videos, all in one studio.</p>
      </div>
    </div>
  );
}
