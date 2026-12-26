"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Check, Lock, Search } from "lucide-react";
import { cn } from "@/lib/utils";

// The three steps, each a small flat scene on a pale grey card. One story runs
// through them: find a skeleton short, take its formula, give it a new topic.
// Every scene is drawn from its own clock, so it loops cleanly.

const W = 440;
const H = 330;
const DIR = "/videos/steps";

type Get = (name: string) => HTMLElement;
type Draw = (t: number, get: Get) => void;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const out = (n: number) => 1 - (1 - n) ** 4;
const inOut = (n: number) => (n < 0.5 ? 8 * n ** 4 : 1 - (-2 * n + 2) ** 4 / 2);
/** How far `t` is through a move that starts at `at`, eased. */
const go = (t: number, at: number, length: number, ease = out) => ease(clamp((t - at) / length));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

function set(el: HTMLElement, { x = 0, y = 0, s = 1, r = 0, o = 1 }: { x?: number; y?: number; s?: number; r?: number; o?: number }) {
  el.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
  el.style.opacity = String(o);
}

/** Shows the first `k` of the text, the newest letters still faint. */
function type(el: HTMLElement, k: number) {
  const letters = el.children;
  const head = k * (letters.length + 3);
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i] as HTMLElement;
    letter.style.display = i < head ? "" : "none";
    letter.style.opacity = String(clamp((head - i) / 3));
  }
}

function Letters({ name, children }: { name: string; children: string }) {
  return (
    <span data-a={name} className="whitespace-pre">
      {[...children].map((letter, i) => (
        <span key={i}>{letter}</span>
      ))}
    </span>
  );
}

function Scene({ seconds, rest, draw, children }: { seconds: number; rest: number; draw: Draw; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cardEl = card.current;
    const stageEl = stage.current;
    if (!cardEl || !stageEl) return;
    const parts = new Map<string, HTMLElement>();
    stageEl.querySelectorAll<HTMLElement>("[data-a]").forEach((el) => parts.set(el.dataset.a!, el));
    const get: Get = (name) => parts.get(name)!;
    const videos = [...stageEl.querySelectorAll("video")];

    const fit = new ResizeObserver(() => {
      stageEl.style.transform = `scale(${cardEl.clientWidth / W})`;
    });
    fit.observe(cardEl);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(rest, get);
      return () => fit.disconnect();
    }

    let frame = 0;
    let last = 0;
    let clock = 0;
    const tick = (now: number) => {
      clock = (clock + Math.min(0.05, last ? (now - last) / 1000 : 0)) % seconds;
      last = now;
      draw(clock, get);
      frame = requestAnimationFrame(tick);
    };
    draw(0, get);
    const seen = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(frame);
        last = 0;
        if (entry.isIntersecting) frame = requestAnimationFrame(tick);
        videos.forEach((video) => (entry.isIntersecting ? void video.play().catch(() => {}) : video.pause()));
      },
      { threshold: 0.15 }
    );
    seen.observe(cardEl);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      fit.disconnect();
    };
  }, [seconds, rest, draw]);

  return (
    <div ref={card} aria-hidden className="vs-step-card">
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" fill="none" stroke="#0b1220" strokeOpacity=".045" strokeWidth="1.5">
        <path d="M-20 96C60 40 96 150 178 104S300 4 460 60" />
        <path d="M-20 140C70 92 110 204 206 150S330 58 460 108" />
        <path d="M-20 262C60 206 150 312 240 246S370 176 460 214" />
        <path d="M-20 306C80 254 164 356 262 292S384 232 460 262" />
      </svg>
      <div ref={stage} className="absolute left-0 top-0 origin-top-left text-[#0c0d10]" style={{ width: W, height: H }}>
        {children}
      </div>
    </div>
  );
}

/** A box placed on the 440 × 330 stage. */
function Box({ name, x, y, w, h, className, style, children }: { name?: string; x: number; y: number; w: number; h: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div data-a={name} className={cn("absolute will-change-transform", className)} style={{ left: x, top: y, width: w, height: h, ...style }}>
      {children}
    </div>
  );
}

function Clip({ name }: { name: string }) {
  return <video src={`${DIR}/${name}.mp4`} poster={`${DIR}/${name}.jpg`} muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1} className="absolute inset-0 h-full w-full object-cover" />;
}

function Picture({ name }: { name: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- small static art inside a scaled stage
  return <img src={`${DIR}/${name}.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />;
}

// ---------------------------------------------------------------------------
// 1. Search, three shorts, one of them far ahead
// ---------------------------------------------------------------------------

const FOUND = [
  { clip: "cat", views: "41K", x: 62 },
  { clip: "braces", views: "12.4M", x: 170 },
  { clip: "misc", views: "88K", x: 278 },
];

const drawFind: Draw = (t, get) => {
  const leave = go(t, 7.5, 0.5, inOut);
  const up = go(t, 1.75, 0.8, inOut) * (1 - leave);

  type(get("query"), clamp((t - 0.35) / 1.05) * (1 - leave));
  get("caret").style.opacity = t < 1.5 ? "1" : t % 1 < 0.5 && up < 0.5 ? "1" : "0";
  set(get("bar"), { y: mix(0, -103, up), s: mix(1, 0.86, up) });
  set(get("under"), { y: mix(0, -40, up), o: 1 - up });

  const pick = go(t, 3.75, 0.8, inOut);
  FOUND.forEach((_, i) => {
    const side = i - 1;
    const rise = go(t, 2.05 + i * 0.11, 0.75);
    const tile = get(`tile${i}`);
    if (side === 0) set(tile, { y: mix(90, 0, rise) - pick * 2, s: 1 + pick * 0.16, o: rise * (1 - leave) });
    else set(tile, { x: -side * pick * 26, y: mix(90, 0, rise) + pick * 6, s: 1 - pick * 0.1, r: side * pick * 5, o: rise * (1 - leave) });
    get(`shade${i}`).style.opacity = String(side === 0 ? 0 : pick * 0.72);
    get(`views${i}`).style.opacity = String(1 - pick);
  });
  const views = 12.4 * go(t, 2.2, 1.3);
  get("count").textContent = views < 1 ? `${Math.round(views * 1000)}K` : `${views.toFixed(1)}M`;
  get("ring").style.opacity = String(pick);

  const badge = go(t, 4.2, 0.55);
  set(get("badge"), { y: mix(14, 0, badge), s: mix(0.7, 1, badge), o: badge * (1 - leave) });
  get("times").textContent = `${(8.6 * go(t, 4.25, 1)).toFixed(1)}×`;
};

export function FindScene() {
  return (
    <Scene seconds={8} rest={6} draw={drawFind}>
      <Box name="under" x={74} y={170} w={292} h={48} className="vs-step-ghost rounded-[16px]" />
      {FOUND.map((item, i) => (
        <Box key={item.clip} name={`tile${i}`} x={item.x} y={112} w={100} h={174} className={cn("rounded-[14px]", i === 1 ? "z-10" : "z-0")}>
          <div className="vs-step-photo">
            <Clip name={item.clip} />
            <div data-a={`shade${i}`} className="absolute inset-0 bg-[#f1f2f5] opacity-0" />
            <div data-a={`views${i}`} className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2.5 pb-2 pt-8 text-[13px] font-semibold tabular-nums text-white">
              {i === 1 ? <span data-a="count">{item.views}</span> : item.views}
              <span className="font-normal text-white/70"> views</span>
            </div>
          </div>
          {i === 1 && <div data-a="ring" className="absolute -inset-px rounded-[15px] border-2 border-white opacity-0 shadow-[0_24px_44px_-14px_rgba(15,23,42,.45)]" />}
        </Box>
      ))}
      <Box name="badge" x={256} y={128} w={104} h={44} className="vs-step-blue z-20 flex items-center justify-center gap-1.5 rounded-[13px] text-white text-[22px] font-semibold tracking-[-0.03em] tabular-nums opacity-0">
        <span data-a="times">8.6×</span>
      </Box>
      <Box name="bar" x={50} y={132} w={340} h={66} className="vs-step-panel z-30 flex items-center gap-3.5 rounded-[18px] px-5 text-[24px] font-medium tracking-[-0.02em]">
        <Search className="h-7 w-7 shrink-0 text-[#6b7280]" strokeWidth={2.2} />
        <span className="flex items-center">
          <Letters name="query">Faceless shorts</Letters>
          <span data-a="caret" className="ml-0.5 h-8 w-[3px] rounded-full bg-[#2a93ff]" />
        </span>
      </Box>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// 2. The short is read, its lines come out, the topic words are taken away
// ---------------------------------------------------------------------------

const FORMULA = [
  { label: "Hook", time: "0:00", before: "The ", topic: "skeleton", after: " is lying to you" },
  { label: "Pattern", time: "0:03", before: "Ten ", topic: "bone", after: " facts, counting down" },
  { label: "Payoff", time: "0:36", before: "The strangest ", topic: "bone", after: " is last" },
];

const drawExtract: Draw = (t, get) => {
  const leave = go(t, 8, 0.5, inOut);
  const shift = go(t, 1.7, 0.85, inOut) * (1 - leave);
  set(get("short"), { x: mix(0, -142, shift), y: 0 });
  set(get("left"), { x: mix(0, 30, shift), r: mix(-6, 0, shift), o: 1 - shift });
  set(get("right"), { x: mix(0, -30, shift), r: mix(6, 0, shift), o: 1 - shift });

  const scan = clamp((t - 0.35) / 1.35);
  const pass = scan < 0.5 ? inOut(scan * 2) : 1 - inOut(scan * 2 - 1);
  const line = get("scan");
  line.style.transform = `translateY(${pass * 214}px)`;
  line.style.opacity = String(clamp(scan * 8) * clamp((1 - scan) * 8));

  const strip = go(t, 5.1, 0.7, inOut) * (1 - leave);
  get("wash").style.opacity = String(strip * 0.9);
  set(get("empty"), { s: mix(0.8, 1, strip), o: strip });

  FORMULA.forEach((_, i) => {
    const show = go(t, 2.15 + i * 0.5, 0.65);
    set(get(`row${i}`), { x: mix(-46, 0, show), o: show * (1 - leave) });
    const cut = go(t, 4.4 + i * 0.14, 0.4, inOut);
    get(`strike${i}`).style.transform = `scaleX(${cut})`;
    const gone = go(t, 5.1 + i * 0.12, 0.6, inOut);
    get(`word${i}`).style.opacity = String(1 - gone);
    get(`slot${i}`).style.opacity = String(gone);
    get(`strike${i}`).style.opacity = String(1 - gone);
    const tick = go(t, 6 + i * 0.12, 0.45);
    set(get(`tick${i}`), { s: mix(0.4, 1, tick), o: tick });
    get(`time${i}`).style.opacity = String(1 - go(t, 5.75 + i * 0.12, 0.25));
  });
};

export function ExtractScene() {
  return (
    <Scene seconds={8.5} rest={7} draw={drawExtract}>
      <Box name="left" x={126} y={72} w={110} h={196} className="vs-step-ghost rounded-[16px]" />
      <Box name="right" x={204} y={72} w={110} h={196} className="vs-step-ghost rounded-[16px]" />
      <Box name="short" x={157} y={55} w={126} h={220} className="z-10">
        <div className="vs-step-photo vs-step-photo-lit">
          <Clip name="braces" />
          <div data-a="wash" className="absolute inset-0 bg-[#f7f8fa] opacity-0" />
          <div data-a="empty" className="absolute inset-0 flex items-center justify-center text-[15px] font-medium text-[#6b7280] opacity-0">Any topic</div>
          <div data-a="scan" className="absolute inset-x-0 top-0 h-[3px] bg-[#2a93ff] opacity-0 shadow-[0_0_18px_5px_rgba(42,147,255,.6)]" />
        </div>
      </Box>
      {FORMULA.map((row, i) => (
        <Box key={row.label} name={`row${i}`} x={156} y={55 + i * 76} w={264} h={68} className="vs-step-panel rounded-[14px] px-3.5 py-2.5 opacity-0">
          <div className="flex h-5 items-center justify-between text-[13px] font-semibold text-[#0b5ed6]">
            {row.label}
            <span className="relative flex h-5 w-8 items-center justify-end">
              <span data-a={`time${i}`} className="font-medium tabular-nums text-[#9aa1ac]">{row.time}</span>
              <span data-a={`tick${i}`} className="absolute right-0 flex h-5 w-5 items-center justify-center rounded-[6px] vs-step-blue text-white opacity-0">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            </span>
          </div>
          <div className="mt-1 whitespace-pre text-[15px] font-medium tracking-[-0.015em]">
            {row.before}
            <span className="relative inline-block">
              <span data-a={`word${i}`}>{row.topic}</span>
              <span data-a={`slot${i}`} className="absolute inset-x-0 inset-y-[2px] rounded-[5px] border border-[#2a93ff] bg-[#dcebff] opacity-0" />
              <span data-a={`strike${i}`} className="absolute inset-x-0 top-[55%] h-[2px] origin-left rounded-full bg-[#2a93ff]" style={{ transform: "scaleX(0)" }} />
            </span>
            {row.after}
          </div>
        </Box>
      ))}
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// 3. Same line, same beats, a new topic each time
// ---------------------------------------------------------------------------

const TOPICS = [
  { word: "skeleton", art: "braces" },
  { word: "pirate", art: "pirate" },
  { word: "lobster", art: "lobster" },
];
const TURN = 3;

const drawBend: Draw = (t, get) => {
  const turn = Math.floor(t / TURN);
  const local = t - turn * TURN;
  const swap = go(local, TURN - 0.75, 0.75, inOut);
  const n = TOPICS.length;

  let width = 0;
  TOPICS.forEach((_, i) => {
    // 0 is the front card, 1 and 2 wait behind it.
    const place = (i - turn + n) % n;
    const card = get(`card${i}`);
    if (place === 0) {
      // The front card swings out, then slips in at the back.
      const away = Math.sin(swap * Math.PI);
      const back = swap > 0.5;
      set(card, { x: mix(0, 62, swap) - away * 128, y: mix(0, 14, swap), s: mix(1, 0.8, swap), r: mix(0, 8, swap) - away * 10 });
      card.style.zIndex = back ? "1" : "4";
      get(`dim${i}`).style.opacity = String(back ? 0.66 * (swap * 2 - 1) : 0);
    } else if (place === 1) {
      set(card, { x: mix(-62, 0, swap), y: mix(14, 0, swap), s: mix(0.8, 1, swap), r: mix(-8, 0, swap) });
      card.style.zIndex = "3";
      get(`dim${i}`).style.opacity = String(mix(0.66, 0, swap));
    } else {
      // Crosses behind to the other side.
      set(card, { x: mix(62, -62, swap), y: 14, s: 0.8, r: mix(8, -8, swap) });
      card.style.zIndex = "2";
      get(`dim${i}`).style.opacity = "0.66";
    }

    const word = get(`topic${i}`);
    const now = place === 0 ? 1 - swap : place === 1 ? swap : 0;
    word.style.opacity = String(clamp(now * 2 - 1));
    word.style.transform = `translateY(${place === 0 ? -26 * swap : place === 1 ? 26 * (1 - swap) : 26}px)`;
    width += word.offsetWidth * now;
  });
  get("slot").style.width = `${width + 18}px`;

  const run = clamp((local - 0.1) / (TURN - 0.85));
  [0, 1, 2].forEach((i) => {
    const fill = clamp(run * 3 - i);
    const bar = get(`fill${i}`);
    bar.style.transform = `scaleX(${fill})`;
    bar.style.opacity = String(1 - swap);
    // The words turn white as the blue passes under them.
    get(`name${i}`).style.color = fill > 0.3 && swap < 0.4 ? "#fff" : "#0c0d10";
    get(`lock${i}`).style.color = fill > 0.92 && swap < 0.4 ? "#fff" : "#9aa1ac";
  });
};

export function BendScene() {
  return (
    <Scene seconds={TURN * TOPICS.length} rest={TURN + 1.5} draw={drawBend}>
      {TOPICS.map((topic, i) => (
        <Box key={topic.word} name={`card${i}`} x={166} y={26} w={108} h={176}>
          <div className="vs-step-photo vs-step-photo-lit">
            {i === 0 ? <Clip name={topic.art} /> : <Picture name={topic.art} />}
            <div data-a={`dim${i}`} className="absolute inset-0 bg-[#f1f2f5] opacity-0" />
          </div>
        </Box>
      ))}
      <Box x={0} y={218} w={W} h={38} className="z-10 flex items-center justify-center whitespace-pre text-[21px] font-medium tracking-[-0.025em]">
        {"The "}
        <span data-a="slot" className="vs-step-blue relative inline-flex text-white h-[34px] items-center justify-center overflow-hidden rounded-[10px]" style={{ width: 108 }}>
          {TOPICS.map((topic, i) => (
            <span key={topic.word} data-a={`topic${i}`} className={cn("absolute", i > 0 && "opacity-0")}>
              {topic.word}
            </span>
          ))}
        </span>
        {" is lying to you"}
      </Box>
      <Box x={36} y={274} w={368} h={34} className="z-10 grid grid-cols-[88px_1fr_104px] gap-1.5">
        {FORMULA.map((row, i) => (
          <div key={row.label} className="vs-step-panel relative flex items-center justify-between overflow-hidden rounded-[10px] px-3 text-[13px] font-medium">
            <span data-a={`fill${i}`} className="absolute inset-0 origin-left vs-step-blue" style={{ transform: "scaleX(0)" }} />
            <span data-a={`name${i}`} className="relative transition-colors duration-200">{row.label}</span>
            <span data-a={`lock${i}`} className="relative transition-colors duration-200">
              <Lock className="h-3 w-3" strokeWidth={2.6} />
            </span>
          </div>
        ))}
      </Box>
    </Scene>
  );
}
