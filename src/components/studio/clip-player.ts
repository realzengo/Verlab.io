// Plays the silent loops of a page without drowning a phone: a clip loads when
// it comes near, only a few play at once, and one left far behind gives its
// decoder and memory back.

import { isLight } from "@/lib/client/power";

/** Clips with a lighter print for small screens: name.mp4 and name-s.mp4, name.jpg and name-s.jpg. */
const HAS_SMALL = /^\/videos\/(films|made|wall|stack)\//;
const PHONE = "(max-width: 639px)";

interface Clip {
  src: string;
  poster?: string;
  seen: number;
}

const clips = new Map<HTMLVideoElement, Clip>();
let nearby: IntersectionObserver | null = null;
let onScreen: IntersectionObserver | null = null;
let queued = false;

const small = (path: string) => (HAS_SMALL.test(path) && (matchMedia(PHONE).matches || isLight()) ? path.replace(/(\.\w+)$/, "-s$1") : path);

/** The most visible clips play, the rest wait on their picture. */
function deal() {
  queued = false;
  const phone = matchMedia(PHONE).matches;
  const most = isLight() ? (phone ? 2 : 5) : phone ? 6 : 16;
  const turn = [...clips].filter(([, clip]) => clip.seen > 0).sort((a, b) => b[1].seen - a[1].seen);
  const playing = new Set(turn.slice(0, most).map(([el]) => el));
  for (const [el, clip] of clips) {
    if (!playing.has(el)) {
      if (!el.paused) el.pause();
      continue;
    }
    if (!el.hasAttribute("src")) el.src = small(clip.src);
    if (el.paused) el.play().catch(() => {});
  }
}

function dealSoon() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(deal);
}

function start() {
  nearby = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const el = target as HTMLVideoElement;
        const clip = clips.get(el);
        if (!clip) continue;
        if (isIntersecting) {
          const picture = clip.poster && small(clip.poster);
          if (picture && el.getAttribute("poster") !== picture) el.poster = picture;
        } else if (el.hasAttribute("src")) {
          el.pause();
          el.removeAttribute("src");
          el.load();
        }
      }
    },
    { rootMargin: "700px 300px" }
  );
  onScreen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        const clip = clips.get(target as HTMLVideoElement);
        if (clip) clip.seen = isIntersecting ? Math.max(intersectionRatio, 0.01) : 0;
      }
      dealSoon();
    },
    { threshold: [0, 0.5] }
  );
  // A phone pauses every clip when the page goes to the background.
  document.addEventListener("visibilitychange", () => !document.hidden && dealSoon());
}

/** Looks after one clip until the returned function is called. */
export function watchClip(el: HTMLVideoElement, src: string, poster?: string) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!nearby || !onScreen) start();
  clips.set(el, { src, poster, seen: 0 });
  nearby!.observe(el);
  // With less motion asked for, or data to save, the picture is enough.
  if (!calm) onScreen!.observe(el);
  return () => {
    clips.delete(el);
    nearby!.unobserve(el);
    onScreen!.unobserve(el);
    el.pause();
    el.removeAttribute("src");
  };
}
