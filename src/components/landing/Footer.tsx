import Image from "next/image";
import Link from "next/link";
import { ChatGPTMarkIcon, ClaudeMarkIcon } from "@/components/landing/AssistantIcons";
import { APP_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { FooterWordmark } from "./site/FooterWordmark";
import "./site/site.css";

type FooterLink = { label: string; href: string };

const COLUMNS: { heading: string; links: FooterLink[] }[] = [
  {
    heading: "Create",
    links: [
      { label: "Video Generator", href: `${APP_URL}/video-generator` },
      { label: "Image Generator", href: `${APP_URL}/image-generator` },
      { label: "Voiceover", href: `${APP_URL}/voiceover-generator` },
      { label: "Scriptwriter", href: `${APP_URL}/scripts` },
      { label: "Clipping", href: `${APP_URL}/clipping` },
    ],
  },
  {
    heading: "Research",
    links: [
      { label: "Niche Finder", href: `${APP_URL}/niches` },
      { label: "Niche Bending", href: `${APP_URL}/bend` },
      { label: "Script Bending", href: "/script-bending" },
      { label: "Transcript Extractor", href: `${APP_URL}/transcripts` },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Claude and ChatGPT", href: "/mcp" },
      { label: "FAQ", href: "/#faq" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "Pricing", href: "/pricing" },
      { label: "Affiliates", href: "/affiliates" },
      { label: "Legal", href: "/legal" },
      { label: "Instagram", href: "https://www.instagram.com/verlab.io/" },
    ],
  },
];

const LEGAL: FooterLink[] = [
  { label: "Terms of Service", href: "/legal/terms" },
  { label: "Privacy Policy", href: "/legal/privacy" },
  { label: "Refund Policy", href: "/legal/refunds" },
];

const QUESTION = encodeURIComponent("What is Verlab (verlab.io) and how does it help faceless creators?");
const ASK = [
  { name: "Claude", href: `https://claude.ai/new?q=${QUESTION}`, Icon: ClaudeMarkIcon },
  { name: "ChatGPT", href: `https://chatgpt.com/?q=${QUESTION}`, Icon: ChatGPTMarkIcon },
];

// The page's edge falling to a thin neck, which opens straight into the star:
// the stream is the star's top point.
const POUR =
  "M-1400 -60 H2840 V13 H1560 C1210 13 936 8 826 52 C752 85 729 146 728 212 C728 268 748 291 818 300 C748 309 731 330 720 392 C709 330 692 309 622 300 C692 291 712 268 712 212 C711 146 688 85 614 52 C504 8 230 13 -120 13 H-1400 Z";

// The light behind the star, as a gradient with many eased stops rather than a
// blurred disc, whose falloff showed rings.
const GLOW = `radial-gradient(closest-side, ${[
  [0, 0.45],
  [18, 0.41],
  [34, 0.31],
  [48, 0.2],
  [61, 0.11],
  [73, 0.05],
  [86, 0.014],
  [100, 0],
]
  .map(([at, alpha]) => `rgba(74,155,255,${alpha}) ${at}%`)
  .join(",")})`;

const LINK = "rounded text-[14px] text-white/60 sm:text-[15px] outline-none transition-colors duration-200 hover:text-white focus-visible:ring-2 focus-visible:ring-[#6db6ff]";

function SiteLink({ link, className }: { link: FooterLink; className?: string }) {
  return link.href.startsWith("https://www.") ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cn(LINK, className)}>
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={cn(LINK, className)}>
      {link.label}
    </Link>
  );
}

/** The pour, out of focus. The blur is the layer's own (CSS), on a box no wider
 * than the screen: an SVG filter over this very wide shape was drawn small and
 * stretched, which made the soft edge look low resolution. */
function Pour({ className, fill }: { className: string; fill: string }) {
  return (
    <span className={cn("absolute -inset-x-16 -bottom-16 -top-16 overflow-hidden", className)}>
      <svg viewBox="0 0 1440 400" className="absolute left-1/2 top-[63px] h-[290px] w-auto max-w-none -translate-x-1/2 overflow-visible sm:h-[400px]">
        <defs>
          <linearGradient id="st-pour-ink" x1="0" y1="0" x2="0" y2="392" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff" />
            <stop offset="0.76" stopColor="#fff" />
            <stop offset="1" stopColor="#a9d0ff" />
          </linearGradient>
        </defs>
        <path d={POUR} fill={fill} />
      </svg>
    </span>
  );
}

/** The dark end of every page: the page above pours into the star, then the
 * links, then the name as wide as the screen. */
export function Footer() {
  return (
    // It overlaps the page by two pixels and starts white: a page height that isn't a
    // whole number of pixels let the dark behind show as a thin line on phones.
    <footer data-tone="dark" className="st-dark relative isolate -mt-0.5 w-full overflow-hidden" style={{ background: "linear-gradient(#fff 4px, var(--st-ground) 4px)" }}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[820px] bg-[radial-gradient(56%_72%_at_50%_100%,rgba(20,96,235,0.72)_0%,rgba(12,60,170,0.38)_42%,transparent_100%)]" />

      {/* The white of the page runs down like milk and becomes the star of the
          Verlab mark. Drawn at a fixed size, so the star is never cropped. */}
      <div aria-hidden className="relative h-[290px] sm:h-[400px]">
        <span
          className="absolute -bottom-[95px] left-1/2 h-[380px] w-[380px] -translate-x-1/2 sm:-bottom-[125px] sm:h-[500px] sm:w-[500px]"
          style={{ background: GLOW }}
        />
        {/* One shape, drawn three times: the light it throws, a tighter halo,
            then the edge itself. The halos are blue, so white never fades to
            black through a dirty grey. They start 3px down, so the seam with
            the page is pure white. */}
        <Pour className="opacity-55 blur-[13px] [clip-path:inset(67px_0_0)] sm:blur-[18px]" fill="#2f86ff" />
        <Pour className="opacity-70 blur-[4.5px] [clip-path:inset(67px_0_0)] sm:blur-[6px]" fill="#8cc2ff" />
        <Pour className="blur-[1.1px] sm:blur-[1.5px]" fill="url(#st-pour-ink)" />
        {/* A grain too fine to see: it breaks up the steps a screen shows in a
            slow, dark gradient. */}
        <span className="absolute inset-x-0 -bottom-[125px] top-[3px] bg-[url(/dither.png)] bg-[length:64px_64px] [mask-image:linear-gradient(#000_70%,transparent)]" />
      </div>

      <div className="relative flex flex-col items-center px-4 text-center">
        <h2 className="st-title st-h2 relative mt-6 text-white">Ready to begin?</h2>
        <p className="mt-3 max-w-[290px] text-balance text-[15px] leading-[1.55] text-white/70 sm:mt-4 sm:max-w-[340px] sm:text-[18px]">Find your niche and make your first video today.</p>
        <Link href="/pricing" className="vs-btn-white mt-5 h-12 w-full rounded-[13px] px-8 text-[15px] font-medium sm:mt-7 sm:h-13 sm:w-auto sm:rounded-[14px] sm:text-[16px] outline-none focus-visible:ring-2 focus-visible:ring-[#6db6ff] focus-visible:ring-offset-4 focus-visible:ring-offset-[#01040c]">
          Get Started
        </Link>
      </div>

      <div className="mx-auto mt-16 grid max-w-[1328px] gap-10 px-4 sm:mt-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <div>
          <Link href="/" aria-label="Verlab Studio, home" className="inline-block rounded outline-none focus-visible:ring-2 focus-visible:ring-[#6db6ff]">
            <Image src="/verlab-studio-logo-white.png" alt="" width={1500} height={384} sizes="180px" className="-ml-1.5 h-8 w-auto sm:ml-0 sm:h-10" />
          </Link>
          <p className="mt-4 max-w-[290px] text-[14px] leading-[21px] sm:mt-5 sm:text-[15px] sm:leading-6 text-white/60">Videos, images, voiceovers and scripts for faceless pages, all in one place.</p>
          <p className="mt-6 text-[14px] sm:mt-8 font-medium text-white">Ask AI about Verlab</p>
          <div className="mt-3 flex gap-2">
            {ASK.map(({ name, href, Icon }) => (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="st-ghost flex h-10 items-center gap-2 px-3.5 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#6db6ff]">
                <Icon className="h-[18px] w-[18px]" />
                {name}
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
          {COLUMNS.map((column) => (
            <div key={column.heading}>
              <h3 className="text-[14px] sm:text-[15px] font-medium text-white">{column.heading}</h3>
              <ul className="mt-3 flex flex-col items-start gap-2.5 sm:mt-4 sm:gap-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <SiteLink link={link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mx-auto mt-12 max-w-[1328px] px-4 sm:mt-24 sm:px-6">
        <div className="flex flex-col gap-3 border-t border-white/12 pt-5 sm:pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-white/60 sm:text-[14px]">&copy; {new Date().getFullYear()} Verlab. All rights reserved.</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {LEGAL.map((link) => (
              <li key={link.label}>
                <SiteLink link={link} className="text-[13px] sm:text-[14px]" />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <FooterWordmark />
    </footer>
  );
}
