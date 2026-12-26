"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  type ComponentType,
  type CSSProperties,
  type SVGProps,
} from "react";
import { ArrowRight, ArrowUpRight, AudioLines, PenLine } from "lucide-react";
import { ClaudeMarkIcon } from "@/components/landing/AssistantIcons";
import { KlingLogo } from "@/components/landing/ModelLogos";
import { VerifiedBadge } from "@/components/landing/VerifiedBadge";
import { cn } from "@/lib/utils";
import { APP_URL } from "@/lib/constants";

interface HeroTool {
  title: string;
  description: string;
  href: string;
  /** Which full-bleed visual the card shows (see HeroMedia). */
  media: "video" | "voice" | "image";
}

const HERO_TOOLS: HeroTool[] = [
  {
    title: "AI Video Generator",
    description: "Generate AI videos without watermarks, ready to post.",
    href: `${APP_URL}/video-generator`,
    media: "video",
  },
  {
    title: "AI Voice Over",
    description: "Generate lifelike voiceovers in dozens of languages.",
    href: `${APP_URL}/voiceover-generator`,
    media: "voice",
  },
  {
    title: "AI Image Generator",
    description: "Create AI images from text prompts, ready to use.",
    href: `${APP_URL}/image-generator`,
    media: "image",
  },
];

interface FeatureCard {
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  logo?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement> & { strokeWidth?: number }>;
  /** Keep the icon's own colors instead of flattening it to ink. */
  iconColor?: boolean;
}

const FEATURE_CARDS: FeatureCard[] = [
  {
    title: "Kling 4.0",
    subtitle: "Now available on Verlab",
    href: `${APP_URL}/video-generator`,
    badge: "New",
    icon: KlingLogo,
  },
  {
    title: "Create images",
    subtitle: "with Nano Banana Pro",
    href: `${APP_URL}/image-generator`,
    logo: "/logos/ai/google-color.svg",
  },
  {
    title: "Write scripts",
    subtitle: "with AI Script Writer",
    href: `${APP_URL}/scripts`,
    icon: PenLine,
  },
  {
    title: "Connect your agent",
    subtitle: "with Verlab MCP",
    href: `${APP_URL}/mcp`,
    icon: ClaudeMarkIcon,
    iconColor: true,
  },
  {
    title: "Create voiceovers",
    subtitle: "with Voice Studio",
    href: `${APP_URL}/voiceover-generator`,
    icon: AudioLines,
  },
  {
    title: "Create videos",
    subtitle: "with Seedance 2.5",
    href: `${APP_URL}/video-generator`,
    logo: "/logos/ai/seedance.webp",
  },
];

/** The voice card's waveform, drawn over a dimmed portrait. */
const WAVE = [18, 34, 58, 42, 76, 52, 88, 64, 40, 70, 96, 60, 82, 46, 72, 54, 90, 38, 62, 80, 48, 30, 56, 36, 22];

function HeroMedia({ kind }: { kind: HeroTool["media"] }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Only play while on screen, no reason to fetch the clip on page load.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (kind === "video") {
    return (
      <video
        ref={videoRef}
        src="/videos/video-generator-showcase.mp4"
        poster="/videos/video-generator-showcase-poster.jpg"
        className="absolute inset-0 h-full w-full object-cover object-[50%_32%]"
        loop
        muted
        playsInline
        preload="none"
        controlsList="nodownload noremoteplayback"
        disablePictureInPicture
        onContextMenu={(event) => event.preventDefault()}
      />
    );
  }
  if (kind === "voice") {
    return (
      <span className="absolute inset-0 bg-[radial-gradient(80%_70%_at_50%_42%,#2f62ff_0%,#1238d8_38%,#071452_72%,#04081f_100%)]">
        <span className="tool-art-loop absolute inset-x-[12%] top-[14%] flex h-[52%] items-center justify-between">
          {WAVE.map((h, i) => (
            <span
              key={i}
              className="hero-wave-bar w-[2%] rounded-full bg-white shadow-[0_0_18px_rgba(160,185,255,0.9)]"
              style={{ height: `${h}%`, animationDelay: `${-(i * 137) % 1400}ms` }}
            />
          ))}
        </span>
      </span>
    );
  }
  return (
    <span className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-0.5 bg-black">
      {["red", "blue", "green", "amber"].map((tone) => (
        <span key={tone} className="relative overflow-hidden">
          <Image src={`/landing/studio/hero-${tone}.jpg`} alt="" fill sizes="260px" className="object-cover" />
        </span>
      ))}
    </span>
  );
}

function HeroToolCard({ title, description, href, media }: HeroTool) {
  return (
    <Link href={href} className="group relative block h-full overflow-hidden rounded-[20px] bg-[#131416]">
      <span className="relative block aspect-[4/5] overflow-hidden sm:aspect-[5/6]">
        <span className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.04]">
          <HeroMedia kind={media} />
        </span>
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black via-black/70 to-transparent" />
      </span>
      <span className="absolute inset-x-0 bottom-0 flex flex-col items-start p-5 sm:p-6">
        <span className="vs-title text-xl leading-tight text-white lg:text-[26px]">{title}</span>
        <span className="mt-1.5 text-sm text-white/65">{description}</span>
        <span className="vs-btn-glass mt-4 h-9 px-4 text-sm text-white! group-hover:bg-white/15">
          Get Started
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </span>
      </span>
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[20px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]" />
    </Link>
  );
}

function FeatureLinkCard({ title, subtitle, href, badge, logo, icon: Icon, iconColor }: FeatureCard) {
  return (
    <Link href={href} className="vs-card flex min-h-[124px] flex-col justify-between gap-3 p-4">
      <span className="flex items-start justify-between">
        <span className="vs-tile h-9 w-9">
          {logo ? (
            <Image src={logo} alt="" width={20} height={20} className="h-5 w-5 object-contain brightness-0 invert" />
          ) : Icon ? (
            <Icon className={cn("h-5 w-5", !iconColor && "text-white", !iconColor && Icon === KlingLogo && "brightness-0 invert")} strokeWidth={2} />
          ) : null}
        </span>
        {badge && <span className="vs-tag h-5! px-1.5! text-[11px]!">{badge}</span>}
      </span>
      <span className="block min-w-0">
        <span className="block truncate text-[15px] font-semibold text-white sm:text-base">{title}</span>
        <span className="mt-0.5 block truncate text-[13px] text-white/50 sm:text-sm">{subtitle}</span>
      </span>
    </Link>
  );
}

// Character tiles for the studio card: neon CRT-tinted cartoon portraits set
// in chrome key-cap frames, tilted, inside a fixed 260x230 art box pinned to
// the card's bottom-right. CHROME is the frame's banded polished-metal face;
// KEYCAP stacks 1px offsets into a visible metal side wall, then a soft drop
// shadow onto the card.
//
// Each tile is its own hover target: the static outer span catches the
// pointer (so the hit area never moves), the inner key animates. Hover lifts
// the key off the card, eases its tilt, and spreads its drop shadow (the side
// wall stays 7px: the key itself doesn't get thicker). Press sinks the key so
// the wall nearly disappears. All three shadow lists have the same shape so
// box-shadow interpolates cleanly.
const CHROME =
  "linear-gradient(145deg,#ffffff 0%,#d3d8e0 16%,#f8f9fb 32%,#a3abb8 52%,#eef0f4 70%,#bcc3ce 86%,#ffffff 100%)";
const WALL_COLORS = ["#d5dae1", "#c4cad3", "#b3bac5", "#a3abb7", "#959eab", "#8a93a1", "#7d8796"];
const keycap = (wall: number[], drop: [string, string]) =>
  [...wall.map((y, i) => `0 ${y}px ${i === 6 ? 1 : 0}px ${WALL_COLORS[i]}`), ...drop].join(",");
const KEYCAP_REST = keycap([1, 2, 3, 4, 5, 6, 7], [
  "0 26px 34px -12px rgba(15,23,42,0.5)",
  "0 10px 16px -8px rgba(15,23,42,0.25)",
]);
const KEYCAP_LIFT = keycap([1, 2, 3, 4, 5, 6, 7], [
  "0 40px 44px -14px rgba(15,23,42,0.42)",
  "0 18px 24px -10px rgba(15,23,42,0.22)",
]);
const KEYCAP_PRESS = keycap([1, 1, 2, 2, 2, 3, 3], [
  "0 12px 16px -10px rgba(15,23,42,0.45)",
  "0 4px 8px -4px rgba(15,23,42,0.25)",
]);
const KEY_EASE = "ease-[cubic-bezier(0.19,1,0.22,1)]";
const STUDIO_TILES = [
  { src: "/landing/studio/hero-green.jpg", left: 26, top: 22, size: 117, rotate: -10 },
  { src: "/landing/studio/hero-red.jpg", left: 158, top: 68, size: 84, rotate: 9 },
  { src: "/landing/studio/hero-amber.jpg", left: 13, top: 151, size: 84, rotate: 11 },
  { src: "/landing/studio/hero-blue.jpg", left: 123, top: 161, size: 82, rotate: -4 },
];

function StudioCard() {
  return (
    <Link
      href={APP_URL}
      className="group relative flex min-h-[262px] flex-col overflow-hidden rounded-[20px] bg-[radial-gradient(90%_120%_at_100%_100%,#2f62ff_0%,#1238d8_34%,#0a1a66_64%,#0b0d16_100%)] p-6 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),inset_0_1px_0_rgba(255,255,255,0.18)] sm:p-7"
    >
      <span className="relative inline-flex h-6 w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 text-[12px] font-medium text-white">
        <span className="h-1.5 w-1.5 rounded-full bg-[#7c9dff]" />
        All-in-one
      </span>
      <span className="vs-title relative mt-4 w-fit text-[28px] leading-none text-white sm:text-[32px]">Verlab Studio</span>
      <span className="relative mt-3 max-w-[250px] text-[15px] leading-[1.45] text-white/70 xl:max-w-[205px] min-[1440px]:max-w-[250px]">
        Find a winning niche, bend it, and post faceless videos audiences come back for.
      </span>
      <span className="vs-btn-white relative mt-6 h-10 w-fit shrink-0 px-5 text-[15px] sm:mt-auto">
        Open Studio
        <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
      </span>

      {/* Phones stack the tiles under the button (no room beside it);
          from sm up they sit in the card's bottom-right corner. */}
      <span
        aria-hidden
        className="pointer-events-none relative -mb-6 -mr-6 mt-3 h-[180px] w-[203px] self-end sm:absolute sm:bottom-0 sm:right-0 sm:m-0 sm:h-[230px] sm:w-[260px]"
      >
        <span className="absolute bottom-0 right-0 h-[230px] w-[260px] origin-bottom-right scale-[0.78] sm:scale-100 xl:scale-[0.76] min-[1440px]:scale-100">
          {STUDIO_TILES.map((t) => (
            <span
              key={t.src}
              className={`group/tile pointer-events-auto absolute transition-transform duration-500 ${KEY_EASE} group-hover:-translate-y-1 hover:z-10`}
              style={{ left: t.left, top: t.top, width: t.size, height: t.size, rotate: `${t.rotate}deg` }}
            >
              <span
                className={`relative block h-full w-full rounded-[24px] p-[6px] [box-shadow:var(--kc-rest)] transition-[translate,scale,rotate,box-shadow] duration-500 ${KEY_EASE} group-hover/tile:-translate-y-2 group-hover/tile:scale-[1.06] group-hover/tile:[rotate:var(--kc-tilt)] group-hover/tile:[box-shadow:var(--kc-lift)] group-active/tile:translate-y-px group-active/tile:scale-[1.02] group-active/tile:[box-shadow:var(--kc-press)] group-active/tile:duration-150 motion-reduce:transition-none`}
                style={
                  {
                    backgroundImage: CHROME,
                    "--kc-rest": KEYCAP_REST,
                    "--kc-lift": KEYCAP_LIFT,
                    "--kc-press": KEYCAP_PRESS,
                    // ease ~60% of the tilt out while lifted
                    "--kc-tilt": `${-t.rotate * 0.6}deg`,
                  } as CSSProperties
                }
              >
                {/* bevel: lit top edge, shaded bottom edge */}
                <span className="pointer-events-none absolute inset-0 rounded-[24px] shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.95),inset_0_-2px_2px_rgba(15,23,42,0.28),inset_1px_0_1px_rgba(255,255,255,0.55)]" />
                <span className="relative block h-full w-full overflow-hidden rounded-[18px]">
                  <Image
                    src={t.src}
                    alt=""
                    fill
                    sizes="240px"
                    className={`object-cover transition-transform duration-700 ${KEY_EASE} group-hover/tile:scale-[1.07] motion-reduce:transition-none`}
                  />
                  {/* a faint glass reflection and a recessed inner edge */}
                  <span className="absolute inset-0 bg-[linear-gradient(150deg,rgba(255,255,255,0.2)_0%,rgba(255,255,255,0.04)_30%,transparent_45%)]" />
                  {/* light sweep across the glass on hover; snaps back unseen on leave */}
                  <span className="absolute inset-0 -translate-x-full bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.12)_41%,rgba(255,255,255,0.5)_49%,rgba(255,255,255,0.14)_57%,transparent_68%)] [transition:none] group-hover/tile:translate-x-full group-hover/tile:[transition:translate_900ms_cubic-bezier(0.45,0,0.2,1)_60ms] motion-reduce:hidden" />
                  <span className="absolute inset-0 rounded-[18px] shadow-[inset_0_2px_5px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(15,23,42,0.4)]" />
                </span>
              </span>
            </span>
          ))}
        </span>
      </span>
    </Link>
  );
}

export function FeaturesGridSection() {
  return (
    <section id="features" className="w-full py-10 sm:py-14 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <VerifiedBadge label="AI Tools" className="mb-5" />
          <h2 className="vs-title vs-title-fade text-[30px] leading-[1.04] sm:text-[44px] lg:text-[56px]">
            Every AI tool, in one place.
          </h2>
          <p className="mt-4 max-w-xl text-base text-white/55 sm:text-lg">
            Generate videos, images, voiceovers, and scripts, all in one place.
          </p>
        </div>

        <div
          className={cn(
            "-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-4 scroll-pl-4",
            "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0"
          )}
        >
          {HERO_TOOLS.map((tool) => (
            <div key={tool.title} className="h-full w-[78%] shrink-0 snap-start sm:w-auto sm:shrink">
              <HeroToolCard {...tool} />
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[minmax(0,0.58fr)_minmax(0,1fr)]">
          <StudioCard />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {FEATURE_CARDS.map((card) => (
              <FeatureLinkCard key={card.title} {...card} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
