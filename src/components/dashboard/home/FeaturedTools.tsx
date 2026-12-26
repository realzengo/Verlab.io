import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PixelBanner } from "@/components/studio/sections";
import { cn } from "@/lib/utils";

const GOOGLE_ICON = "/logos/ai/google-color.svg";
const GPT_ICON = "/logos/ai/chatgpt.png";
const GROK_ICON = "/logos/ai/grok.svg";
const KLING_ICON = "/logos/ai/kling.svg";
const SEEDANCE_ICON = "/logos/ai/seedance.webp";
const SORA_ICON = "/logos/ai/sora.svg";

interface FeaturedModel {
  name: string;
  description: string;
  kind: "Video" | "Image";
  href: string;
  logo: string;
  /** Shows the blue "New" pill beside the kind. */
  isNew?: boolean;
  /** The highlighted card (blue edge + soft halo); others take that look on hover. */
  featured?: boolean;
}

const MODELS: FeaturedModel[] = [
  {
    name: "Seedance 2.5",
    description: "Up to 30s in 1080p",
    kind: "Video",
    href: "/video-generator",
    logo: SEEDANCE_ICON,
      },
  {
    name: "Kling 3.0",
    description: "Best for cinematic shots",
    kind: "Video",
    href: "/video-generator",
    logo: KLING_ICON,
  },
  {
    name: "Veo 3 Quality",
    description: "Native audio, premium realism",
    kind: "Video",
    href: "/video-generator",
    logo: GOOGLE_ICON,
  },
  {
    name: "Sora 2",
    description: "Strong physics & realism",
    kind: "Video",
    href: "/video-generator",
    logo: SORA_ICON,
  },
  {
    name: "Nano Banana Pro",
    description: "Highest quality photoreal stills",
    kind: "Image",
    href: "/image-generator",
    logo: GOOGLE_ICON,
  },
  {
    name: "GPT Image 2",
    description: "Sharp detail, follows a long prompt",
    kind: "Image",
    href: "/image-generator",
    logo: GPT_ICON,
  },
  {
    name: "Grok Imagine",
    description: "Fast, expressive motion",
    kind: "Video",
    href: "/video-generator",
    logo: GROK_ICON,
  },
  {
    name: "Veo 3 Fast",
    description: "Faster & cheaper native audio",
    kind: "Video",
    href: "/video-generator",
    logo: GOOGLE_ICON,
  },
];

const CARD =
  "vs-card vs-card-hover text-heading group flex flex-col p-4 outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const CARD_LIT = "plan-head plan-head-pro rounded-2xl p-4 flex flex-col group outline-none transition-[filter] hover:brightness-110";

export function FeaturedTools({ base = "" }: { base?: string }) {
  return (
    <section>
      <h2 className="sr-only">Top models</h2>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <PixelBanner
        href={`${base}/bend`}
        cta="Start with a niche"
        title="Find the niche."
        accent="Make the video."
        text="Start from a format that already works and bend it into yours."
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-3">
        {MODELS.map((model) => (
          <Link key={model.name} href={`${base}${model.href}`} className={model.featured ? CARD_LIT : CARD}>
            <div className="flex items-start justify-between gap-2">
              <span className={cn("vs-tile h-9 w-9", model.featured && "bg-white/20!")}>
                <Image
                  src={model.logo}
                  alt=""
                  width={20}
                  height={20}
                  className={cn("h-5 w-5 object-contain brightness-0", model.featured ? "invert" : "dark:invert")}
                />
              </span>
              <div className="flex items-center gap-1.5">
                {model.isNew && <span className="vs-tag">New</span>}
                <span className={cn("vs-tag-soft", "shadow-none!", model.featured ? "bg-black/25! text-white!" : "bg-(--vs-fill-hover)! text-subtle!")}>{model.kind}</span>
              </div>
            </div>

            <h3 className="mt-6 truncate text-base font-semibold leading-5 tracking-[-0.02em]">
              {model.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] opacity-60">
              {model.description}
            </p>
          </Link>
        ))}
        <Link href={`${base}/video-generator`} className={cn(CARD, "bg-(--vs-grey) hover:bg-(--vs-grey-hover) items-start justify-between sm:max-xl:hidden max-sm:hidden")}>
          <span className="vs-tile h-9 w-9">
            <ArrowRight className="h-[18px] w-[18px]" />
          </span>
          <span className="mt-6 text-base font-semibold leading-5 tracking-[-0.02em]">All the models</span>
        </Link>
      </div>
      </div>
    </section>
  );
}
