"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Heart, MessageCircle, Send, TrendingUp } from "lucide-react";
import { TikTokIcon, YouTubeIcon } from "@/components/landing/PlatformIcons";
import { isLight } from "@/lib/client/power";
import { cn } from "@/lib/utils";

/** The faceless shorts that get found, one after the other. */
const FOUND = [
  { name: "blackbeard", niche: "Pirate history", from: "TikTok" },
  { name: "gatekeeper", niche: "Dark fantasy", from: "YouTube" },
  { name: "hostess", niche: "True crime", from: "TikTok" },
  { name: "eye", niche: "Science facts", from: "YouTube" },
];
/** The ones scrolled past on the way. */
const PASSED = ["corporal", "start-line", "rivals", "pool", "hannibal", "bend-rival", "police", "soaked", "no-sleep"];
const SKIP = 3;
const STEP = SKIP + 1;

const SCROLL = 1900;
const STAY = 4400;

const found = (turn: number) => FOUND[turn % FOUND.length];

/** A phone scrolls the feed by itself, past one short after another, and stops
 * on the one that is taking off: the frame closes on it, the hearts go up, its
 * niche appears. One short plays at a time; the rest is transforms. */
export function FeedFinder() {
  const box = useRef<HTMLDivElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState(0);
  const [locked, setLocked] = useState(false);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const scroll = useRef<Animation | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const close = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "600px 0px" });
    const seen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    close.observe(el);
    seen.observe(el);
    return () => {
      close.disconnect();
      seen.disconnect();
    };
  }, []);

  // The found short is now the first of the reel: back to the top, unseen.
  useLayoutEffect(() => {
    scroll.current?.cancel();
    scroll.current = null;
  }, [turn]);

  useEffect(() => {
    if (!visible) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = [setTimeout(() => setLocked(true), 250)];
    if (!calm) {
      timers.push(
        setTimeout(() => setLocked(false), 250 + STAY),
        setTimeout(() => {
          const move = reel.current?.animate([{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(0, ${-STEP * 100}%, 0)` }], {
            duration: SCROLL,
            easing: "cubic-bezier(0.62, 0, 0.12, 1)",
            fill: "forwards",
          });
          if (!move) return;
          scroll.current = move;
          move.onfinish = () => setTurn((n) => n + 1);
        }, 600 + STAY)
      );
    }
    return () => {
      timers.forEach(clearTimeout);
      scroll.current?.cancel();
      scroll.current = null;
    };
  }, [turn, visible]);

  const now = found(turn);
  const shorts = Array.from({ length: STEP + 1 }, (_, i) => {
    const at = turn * STEP + i;
    const lead = i % STEP === 0;
    return { at, i, lead, name: lead ? found(turn + i / STEP).name : PASSED[(turn * SKIP + i - 1) % PASSED.length] };
  });

  return (
    <div ref={box} aria-hidden className="st-feed" data-locked={(locked && visible) || undefined} data-from={now.from}>
      <div className="st-feed-glow" />
      <div className="st-feed-source is-tiktok">
        <span>
          <TikTokIcon />
        </span>
        <i />
      </div>
      <div className="st-feed-source is-youtube">
        <span>
          <YouTubeIcon />
        </span>
        <i />
      </div>
      <div className="st-feed-phone">
        <div className="st-feed-screen">
          <div ref={reel} className="st-feed-reel">
            {near &&
              shorts.map(({ at, i, lead, name }) => (
                <div key={at} className="st-feed-short" style={{ top: `${i * 100}%` }}>
                  {lead ? (
                    <>
                      <picture>
                        <source media="(max-width: 639px)" srcSet={`/videos/rising/${name}-s.jpg`} />
                        <img src={`/videos/rising/${name}.jpg`} alt="" />
                      </picture>
                      <Film name={name} on={i === 0 && visible} />
                    </>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- it flies past: the small print is enough
                    <img src={`/videos/wall/${name}-s.jpg`} alt="" />
                  )}
                </div>
              ))}
          </div>
          <div className="st-feed-side">
            <span className="st-feed-heart">
              <Heart />
              {[0, 1, 2, 3, 4].map((n) => (
                <Heart key={n} className="st-feed-fly" />
              ))}
            </span>
            <MessageCircle />
            <Send />
          </div>
          <div className="st-feed-lock">
            <b />
            <b />
            <b />
            <b />
          </div>
        </div>
        <div className="st-feed-island" />
      </div>
      <div className="st-feed-card">
        {near && (
          // eslint-disable-next-line @next/next/no-img-element -- 120 px, already cut to size
          <img src={`/images/rising/${now.name}.webp`} alt="" width={52} height={52} />
        )}
        <span>
          {now.niche}
          <small>Faceless, on {now.from}</small>
        </span>
        <em>
          <TrendingUp />
          Taking off
        </em>
      </div>
    </div>
  );
}

/** The film over its own first picture, shown once it really plays. */
function Film({ name, on }: { name: string; on: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [plays, setPlays] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const saves = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!el || saves || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const small = isLight() || matchMedia("(max-width: 639px)").matches;
    el.src = `/videos/rising/${name}${small ? "-s" : ""}.mp4`;
    return () => {
      el.removeAttribute("src");
      el.load();
    };
  }, [name]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const run = () => {
      if (!document.hidden && el.hasAttribute("src")) el.play().catch(() => {});
    };
    run();
    document.addEventListener("visibilitychange", run);
    return () => {
      document.removeEventListener("visibilitychange", run);
      el.pause();
    };
  }, [on]);

  return <video ref={ref} muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1} onPlaying={() => setPlays(true)} className={cn(plays && "is-on")} />;
}
