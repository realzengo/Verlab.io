"use client";

import Link from "next/link";
import type { NavMenuItem, NavMenuSection } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ToolFilm, type ToolFilmName } from "./ToolFilm";

export interface MegaCard {
  title: string;
  href: string;
  film: ToolFilmName;
  badge?: string;
}

/** The media row both top bars show: the site's and the app's. */
export const MENU_CARDS: MegaCard[] = [
  { title: "AI Video Generator", href: "/video-generator", film: "video", badge: "New" },
  { title: "AI Clipping", href: "/clipping", film: "clipping" },
  { title: "Niche Bend", href: "/bend", film: "bend" },
  { title: "AI Image Generator", href: "/image-generator", film: "image" },
];

function MenuCard({ card, href, onNavigate }: { card: MegaCard; href: string; onNavigate?: () => void }) {
  return (
    <Link href={href} onClick={onNavigate} className="group block min-w-0 outline-none">
      <span className="relative block aspect-[16/10] overflow-hidden rounded-[14px] bg-white ring-primary group-focus-visible:ring-2">
        <ToolFilm
          name={card.film}
          className="transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-105"
        />
        {card.badge && <span className="vs-tag absolute left-2.5 top-2.5 h-[18px]! text-[10px]!">{card.badge}</span>}
      </span>
      <span className="mt-2 block truncate px-0.5 text-[13px] font-medium text-heading">{card.title}</span>
    </Link>
  );
}

/** The top bar's mega menu: a row of media cards over the full tool list.
 * Follows `.dark`, so the site and both app themes share it. */
export function MegaPanel({
  cards = MENU_CARDS,
  columns,
  hrefPrefix = "",
  isActive,
  onNavigate,
  className,
}: {
  cards?: MegaCard[];
  columns: NavMenuSection[][];
  /** Prepended to every link (the landing page links to the app's host). */
  hrefPrefix?: string;
  isActive?: (href: string) => boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  const row = (entry: NavMenuItem) => (
    <Link
      key={entry.href}
      href={`${hrefPrefix}${entry.href}`}
      onClick={onNavigate}
      aria-current={isActive?.(entry.href) ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl p-2 outline-none transition-colors duration-200 hover:bg-(--vs-fill-hover) focus-visible:ring-2 focus-visible:ring-primary",
        isActive?.(entry.href) && "bg-(--vs-fill)",
      )}
    >
      <span className="vs-tile h-9 w-9">
        <entry.icon size={18} weight="fill" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5 text-heading">
          <span className="truncate">{entry.title}</span>
          {entry.badge && <span className="vs-tag-soft">{entry.badge}</span>}
        </span>
        <span className="block truncate text-xs leading-4 text-subtle">{entry.description}</span>
      </span>
    </Link>
  );

  return (
    <div className={cn("vs-pop bg-white! dark:bg-[rgba(10,10,12,0.95)]! dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09),0_32px_80px_-20px_rgba(0,0,0,0.9)]! w-[min(860px,calc(100vw-32px))] rounded-[26px] p-4", className)}>
      <div className="grid grid-cols-4 gap-3">
        {cards.map((card) => (
          <MenuCard key={card.title} card={card} href={`${hrefPrefix}${card.href}`} onNavigate={onNavigate} />
        ))}
      </div>
      <div className="my-4 h-px bg-(--vs-line)" />
      <div className="grid grid-cols-2 gap-4">
        {columns.map((column, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-3">
            {column.map((section) => (
              <div key={section.title}>
                <p className="px-2 pb-1 text-xs font-medium text-subtle">{section.title}</p>
                {section.items.map(row)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
