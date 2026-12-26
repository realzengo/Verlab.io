"use client";

import { useState } from "react";
import Link from "next/link";
import { ToolFilm, type ToolFilmName } from "@/components/dashboard/ToolFilm";
import { cn } from "@/lib/utils";

const TOOLS: { title: string; description: string; href: string; film: ToolFilmName; cta: string }[] = [
  {
    title: "One long video, a week of viral clips",
    description: "Clipping",
    href: "/clipping",
    film: "clipping",
    cta: "Try Clipping",
  },
  {
    title: "Bend a winning format into a new niche",
    description: "Niche Bending",
    href: "/bend",
    film: "bend",
    cta: "Try Niche Bending",
  },
  {
    title: "Covers and thumbnails that stop the scroll",
    description: "Image Generator",
    href: "/image-generator",
    film: "image",
    cta: "Try Image Generator",
  },
  {
    title: "Every word of any short, with timestamps",
    description: "Transcript Extractor",
    href: "/transcripts",
    film: "transcript",
    cta: "Try Transcripts",
  },
];

/** A big film with its playlist beside it: pointing at a row, or focusing it,
 * puts that tool on the big screen. */
export function ToolsGrid() {
  const [active, setActive] = useState(0);
  const tool = TOOLS[active];

  return (
    <section>
      <h2 className="vs-title text-xl leading-[26px] tracking-normal! text-heading">Browse our tools</h2>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr] lg:gap-8">
        <Link href={tool.href} className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="vs-media aspect-video">
            <ToolFilm key={tool.film} name={tool.film} className="vs-media-zoom motion-safe:animate-[note-fade_350ms_ease-out]" />
            <span aria-hidden className="absolute inset-x-0 bottom-0 hidden h-1/2 sm:block bg-gradient-to-t from-black/85 to-transparent" />
            <span className="absolute inset-x-7 bottom-6 hidden sm:block">
              <span className="block text-lg font-semibold leading-7 tracking-[-0.02em] text-white sm:text-2xl sm:leading-8">{tool.title}</span>
              <span className="mt-1 block text-[13px] font-medium text-white/60">{tool.description}</span>
            </span>
          </span>
        </Link>

        <div className="flex min-w-0 flex-col justify-between gap-5">
          <ul className="divide-y divide-(--vs-line)">
            {TOOLS.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className={cn(
                    "group flex items-center gap-5 py-3 outline-none transition-opacity duration-300",
                    i === active ? "opacity-100" : "opacity-45 hover:opacity-100"
                  )}
                >
                  <span
                    className={cn(
                      "relative block aspect-[16/9] w-[116px] shrink-0 overflow-hidden rounded-[10px] bg-[#07080d] transition-shadow duration-300 sm:w-[136px]",
                      i === active ? "shadow-[0_0_0_2px_var(--color-heading)]" : "shadow-[0_0_0_1px_var(--vs-line)]"
                    )}
                  >
                    <ToolFilm name={item.film} still />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-base font-semibold leading-5 tracking-[-0.015em] text-heading sm:text-lg sm:leading-6">{item.title}</span>
                    <span className="mt-1 block text-[13px] font-medium text-subtle">{item.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Link href={tool.href} className="vs-btn h-11 rounded-xl px-6 text-sm">
              {tool.cta}
            </Link>
            <Link href="/tools" className="vs-btn-glass h-11 rounded-xl px-5 text-sm">
              View all tools
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
