import { Fragment, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ToolFilm, type ToolFilmName } from "@/components/dashboard/ToolFilm";
import { APP_URL } from "@/lib/constants";
import type { Block } from "@/lib/blog";
import { cn } from "@/lib/utils";

const LINK = "font-medium text-[#0b5ed6] underline decoration-[#0b5ed6]/30 underline-offset-[3px] transition-colors hover:decoration-[#0b5ed6]";

/** **Bold** and [links](/somewhere), nothing else. */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i): ReactNode => {
    if (part.startsWith("**")) return <strong key={i} className="font-semibold text-heading">{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!link) return <Fragment key={i}>{part}</Fragment>;
    return link[2].startsWith("/") ? (
      <Link key={i} href={link[2]} className={LINK}>
        {link[1]}
      </Link>
    ) : (
      <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" className={LINK}>
        {link[1]}
      </a>
    );
  });
}

const TOOLS: Record<string, { name: string; href: string; film: ToolFilmName }> = {
  niches: { name: "Niche Finder", href: `${APP_URL}/niches`, film: "niches" },
  bend: { name: "Niche Bending", href: `${APP_URL}/bend`, film: "bend" },
  script: { name: "Scriptwriter", href: `${APP_URL}/scripts`, film: "script" },
  video: { name: "Video Generator", href: `${APP_URL}/video-generator`, film: "video" },
  image: { name: "Image Generator", href: `${APP_URL}/image-generator`, film: "image" },
  voice: { name: "Voiceover", href: `${APP_URL}/voiceover-generator`, film: "voice" },
  clipping: { name: "Clipping", href: `${APP_URL}/clipping`, film: "clipping" },
  chat: { name: "Claude and ChatGPT", href: "/mcp", film: "mcp" },
};

function ToolCard({ tool, label }: { tool: string; label: string }) {
  const item = TOOLS[tool];
  if (!item) return null;
  return (
    <Link href={item.href} className="group my-10 flex flex-col gap-5 rounded-[24px] bg-[#f6f7f8] p-3 outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center sm:gap-7">
      <span className="relative block aspect-video shrink-0 overflow-hidden rounded-[16px] bg-white sm:w-[260px]">
        <ToolFilm name={item.film} />
      </span>
      <span className="px-3 pb-3 sm:px-0 sm:py-2 sm:pr-6">
        <span className="block text-[14px] font-medium text-subtle">{item.name}</span>
        <span className="mt-1 block text-balance text-[20px] font-semibold leading-[1.3] tracking-[-0.03em] text-heading">{label}</span>
        <span className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#0b5ed6]">
          Open it
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </span>
    </Link>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "h2":
      return (
        <h2 id={block.id} className="st-title mt-14 scroll-mt-24 text-[27px] leading-[1.2] text-heading sm:text-[32px]">
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3 id={block.id} className="mt-9 scroll-mt-24 text-[20px] font-semibold leading-[1.35] tracking-[-0.025em] text-heading">
          {block.text}
        </h3>
      );
    case "p":
      return (
        <p className="mt-5">
          <Inline text={block.text} />
        </p>
      );
    case "note":
      return (
        <div className="mt-8 rounded-[20px] bg-[#eef5ff] px-6 py-5 text-[17px] leading-[1.65] text-[#1c3557] sm:px-7 sm:py-6">
          <Inline text={block.text} />
        </div>
      );
    case "ul":
    case "ol": {
      const List = block.kind;
      return (
        <List className={cn("mt-5 space-y-2.5 pl-6 marker:text-[#1f7df0]", block.kind === "ul" ? "list-disc" : "list-decimal marker:font-semibold")}>
          {block.items.map((item) => (
            <li key={item} className="pl-1.5">
              <Inline text={item} />
            </li>
          ))}
        </List>
      );
    }
    case "table":
      return (
        <div className="mt-8 overflow-x-auto rounded-[20px] shadow-[inset_0_0_0_1px_rgba(12,18,32,0.09)]" tabIndex={0} role="region" aria-label={block.head.join(", ")}>
          <table className="w-full min-w-[480px] border-collapse text-left text-[16px] leading-[1.5]">
            <thead>
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} scope="col" className="bg-[#f6f7f8] px-5 py-3.5 text-[14px] font-semibold text-heading first:rounded-tl-[20px] last:rounded-tr-[20px]">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="border-t border-[#e9ebef]">
                  {row.map((cell, j) => (
                    <td key={j} className={cn("px-5 py-3.5 align-top", j === 0 && "font-medium text-heading")}>
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "pictures":
      return (
        <figure className="mt-10">
          <div className={cn("grid gap-3", block.files.length === 3 ? "grid-cols-3" : block.files.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
            {block.files.map((file) => (
              <span key={file} className={cn("relative block overflow-hidden rounded-[18px] bg-[#f6f7f8]", block.files.length > 1 ? "aspect-[9/14]" : "aspect-video")}>
                <Image src={`/${file}.jpg`} alt="" fill sizes="(max-width: 760px) 33vw, 240px" className="object-cover" />
              </span>
            ))}
          </div>
          <figcaption className="mt-3.5 text-[15px] leading-[1.5] text-subtle">{block.caption}</figcaption>
        </figure>
      );
    case "steps":
      return (
        <ol className="mt-8 grid gap-3 sm:grid-cols-2">
          {block.items.map((item, i) => (
            <li key={item.label} className="rounded-[20px] bg-[#f6f7f8] p-5 sm:p-6">
              <span className="flex items-center gap-3 text-[18px] font-semibold tracking-[-0.025em] text-heading">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[linear-gradient(180deg,#2a93ff,#0b5ed6)] text-[14px] tracking-normal text-white">{i + 1}</span>
                {item.label}
              </span>
              <span className="mt-2.5 block text-[16px] leading-[1.55]">
                <Inline text={item.text} />
              </span>
            </li>
          ))}
        </ol>
      );
    case "bars": {
      const most = Math.max(...block.items.map((item) => item.value));
      return (
        <figure className="mt-8 rounded-[24px] bg-[#f6f7f8] p-6 sm:p-8">
          <figcaption className="text-[17px] font-semibold tracking-[-0.02em] text-heading">{block.title}</figcaption>
          <dl className="mt-5 space-y-4">
            {block.items.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between gap-4 text-[15px]">
                  <dt>{item.label}</dt>
                  <dd className="font-semibold tabular-nums text-heading">{item.shown}</dd>
                </div>
                <span aria-hidden className="mt-1.5 block h-2.5 rounded-full bg-[#e4e8ef]">
                  <span className="block h-full rounded-full bg-[linear-gradient(90deg,#0b5ed6,#2a93ff)]" style={{ width: `${Math.max(1.5, (item.value / most) * 100)}%` }} />
                </span>
              </div>
            ))}
          </dl>
        </figure>
      );
    }
    case "tool":
      return <ToolCard tool={block.tool} label={block.label} />;
  }
}

export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="text-[17px] leading-[1.75] text-body sm:text-[18px]">
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </div>
  );
}
