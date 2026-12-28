"use client";

import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useAppPathname } from "@/lib/client/app-pathname";
import { Search, ShieldCheck, X } from "lucide-react";
import { SIDEBAR_NAV } from "@/lib/mock-data";
import { CommandPalette } from "@/components/dashboard/CommandPalette";
import { OPEN_SEARCH_EVENT } from "@/components/dashboard/TopBar";
import { DiscordIcon } from "@/components/icons/DiscordIcon";
import type { NavItem } from "@/lib/types";
import { cn } from "@/lib/utils";

// Rows grouped the way the rail shows them: the unsectioned top group first,
// then one block per `section`, each under its small grey heading.
const NAV_GROUPS = SIDEBAR_NAV.reduce<{ section: string | null; items: NavItem[] }[]>((groups, item) => {
  const section = item.section ?? null;
  const last = groups[groups.length - 1];
  if (last && last.section === section) last.items.push(item);
  else groups.push({ section, items: [item] });
  return groups;
}, []);

const ROW =
  "group flex h-11 w-full items-center gap-3 rounded-xl px-2.5 text-left text-[15px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40";
const ROW_ACTIVE = "bg-(--vs-fill-hover) text-heading";
const ROW_IDLE = "text-body hover:bg-(--vs-fill)";
const ICON = "h-5 w-5 shrink-0";
const ICON_STROKE = 1.6;
const HEADER_BUTTON =
  "flex h-9 w-9 items-center justify-center rounded-[10px] text-subtle outline-none transition-colors hover:bg-(--vs-fill-hover) hover:text-heading focus-visible:ring-2 focus-visible:ring-primary/40";

/**
 * The phone and tablet drawer (the desktop navigation is TopBar). It also
 * hosts the ⌘K palette for every screen size.
 */
export function Sidebar({
  mobileOpen,
  onCloseMobile,
  isAdmin,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  isAdmin: boolean;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = useAppPathname();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    const openSearch = () => setSearchOpen(true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_SEARCH_EVENT, openSearch);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_EVENT, openSearch);
    };
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <aside
        inert={!mobileOpen}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[288px] max-w-[86vw] flex-col border-r border-(--vs-line) bg-(--app-canvas) transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between pl-4 pr-2.5">
          <Link href="/" onClick={onCloseMobile} aria-label="Verlab home" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            <Image src="/logo-full-light.png" alt="Verlab Studio" width={600} height={178} draggable={false} className="h-8 w-auto dark:hidden" />
            <Image src="/logo-full-dark.png" alt="Verlab Studio" width={600} height={178} draggable={false} className="hidden h-8 w-auto dark:block" />
          </Link>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                setSearchOpen(true);
              }}
              aria-label="Search"
              className={HEADER_BUTTON}
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <button type="button" onClick={onCloseMobile} aria-label="Close menu" className={HEADER_BUTTON}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav aria-label="Menu" className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2.5 pb-4 pt-2">
          {NAV_GROUPS.map((group) => (
            <Fragment key={group.section ?? "main"}>
              {group.section && <p className="mt-4 px-2.5 pb-1 text-xs font-medium text-subtle">{group.section}</p>}
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    aria-current={active ? "page" : undefined}
                    className={cn(ROW, active ? ROW_ACTIVE : ROW_IDLE)}
                  >
                    {/* Discord's glyph is solid, so it's drawn a touch smaller. */}
                    <item.icon
                      className={cn(ICON, active ? "text-primary" : "text-subtle", item.icon === DiscordIcon && "p-[2px]")}
                      strokeWidth={ICON_STROKE}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge && <span className="vs-tag-soft">{item.badge}</span>}
                  </Link>
                );
              })}
            </Fragment>
          ))}

          {isAdmin && (
            <Link href="/admin" onClick={onCloseMobile} className={cn(ROW, ROW_IDLE, "mt-auto")}>
              <ShieldCheck className={cn(ICON, "text-subtle")} strokeWidth={ICON_STROKE} aria-hidden="true" />
              <span className="min-w-0 truncate">Admin</span>
            </Link>
          )}
        </nav>
      </aside>

      {searchOpen && createPortal(<CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />, document.body)}
    </>
  );
}
