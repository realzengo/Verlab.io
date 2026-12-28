"use client";

import { Title3D } from "@/components/studio/Title3D";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAppPathname } from "@/lib/client/app-pathname";
import { AnimatePresence, motion } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import { ChevronDown, Menu, Rocket, Search, ShieldCheck } from "lucide-react";
import { SIDEBAR_NAV, TOOLS_MENU } from "@/lib/mock-data";
import { MegaPanel } from "@/components/dashboard/MegaPanel";
import { ProfileDropdown } from "@/components/dashboard/ProfileDropdown";
import { UpgradeModal } from "@/components/pricing/popups";
import { DiscordIcon } from "@/components/icons/DiscordIcon";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

// The top bar's links, in order. Shorter than the drawer's labels so the row
// fits; below `xl` the ones marked `wide` are only in the Tools menu.
const NAV_LINKS: { label: string; href: string; wide?: boolean; badge?: string }[] = [
  { label: "Home", href: "/" },
  { label: "Video", href: "/video-generator" },
  { label: "Image", href: "/image-generator" },
  { label: "Clipping", href: "/clipping", wide: true, badge: "Beta" },
  { label: "Niche Finder", href: "/niches" },
  { label: "Niche Bending", href: "/bend", wide: true },
  { label: "Tools", href: "/tools" },
  { label: "MCP", href: "/mcp" },
  { label: "My library", href: "/library" },
];
// Tools with no link of their own light up "Tools".
const TOOLS_ONLY = ["/scripts", "/voiceover-generator", "/transcripts"];
const MENU_CLOSE_DELAY_MS = 140;
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Opens the ⌘K palette, which lives in the Sidebar. */
export const OPEN_SEARCH_EVENT = "verlab-open-search";

const ICON_BUTTON = "vs-btn-glass h-8! w-8 shrink-0 items-center justify-center";

function defaultHeading(pathname: string): string {
  const match = SIDEBAR_NAV.find((item) => pathname.startsWith(item.href) && item.href !== "/");
  if (match) return match.label;
  if (pathname.startsWith("/settings")) return "Settings";
  return "Verlab";
}

function firstName(user: User | null): string {
  const meta = user?.user_metadata as { full_name?: string; name?: string } | undefined;
  const full = meta?.full_name ?? meta?.name ?? user?.email?.split("@")[0] ?? "";
  const first = full.split(" ")[0];
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : "";
}

// "Welcome back" only for the session right after an explicit sign-in
// (Supabase's SIGNED_IN event) -- a plain page reload with a persisted
// session fires INITIAL_SESSION instead, so that stays a plain "Hey".
const FRESH_LOGIN_KEY = "verlab-fresh-login";

function greeting(justSignedIn: boolean): string {
  return justSignedIn ? "Welcome back" : "Hey";
}

export function TopBar({
  heading,
  onMenuClick,
  isPaywalled = false,
  isAdmin = false,
}: {
  heading?: string;
  isAdmin?: boolean;
  onMenuClick: () => void;
  /** No active plan: hides the credit balance, and on a tool page (where the content is already the pricing view) the Upgrade button too. */
  isPaywalled?: boolean;
}) {
  const pathname = useAppPathname();
  const isHome = pathname === "/";
  const isTools = pathname.startsWith("/tools");
  // Home and Tools stay open without a plan (see app/(open)); everywhere else
  // the page is the pricing view.
  const showsPricing = isPaywalled && !isHome && !isTools;
  const resolvedHeading = (showsPricing ? "Pricing" : heading) ?? defaultHeading(pathname);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [justSignedIn, setJustSignedIn] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(FRESH_LOGIN_KEY) === "1"
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openMenu = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenuOpen(true);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenuOpen(false), MENU_CLOSE_DELAY_MS);
  };
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!isHome) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "SIGNED_IN") {
        sessionStorage.setItem(FRESH_LOGIN_KEY, "1");
        setJustSignedIn(true);
      } else if (event === "SIGNED_OUT") {
        sessionStorage.removeItem(FRESH_LOGIN_KEY);
        setJustSignedIn(false);
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, [isHome]);

  const hideHeading =
    !showsPricing &&
    (isHome ||
      pathname.startsWith("/scripts") ||
      pathname.startsWith("/library") ||
      pathname.startsWith("/transcripts") ||
      pathname.startsWith("/mcp") ||
      pathname.startsWith("/image-generator") ||
      pathname.startsWith("/video-generator") ||
      pathname.startsWith("/voiceover-generator") ||
      pathname.startsWith("/bend") ||
      pathname.startsWith("/clipping") ||
      pathname.startsWith("/tools") ||
      pathname.startsWith("/settings"));

  const showHeading = !hideHeading || isHome || isTools;

  return (
    <>
      <header className="sticky top-0 z-40 flex h-(--app-nav-h) items-center gap-2 bg-(--app-canvas) px-3 sm:px-5">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-heading hover:bg-(--vs-fill-hover) lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/" aria-label="Verlab home" className="flex shrink-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary lg:mr-2">
          <Image src="/logo-full-light.png" alt="Verlab Studio" width={600} height={178} priority draggable={false} className="h-7 w-auto dark:hidden sm:h-8" />
          <Image src="/logo-full-dark.png" alt="Verlab Studio" width={600} height={178} priority draggable={false} className="hidden h-7 w-auto dark:block sm:h-8" />
        </Link>

        <nav aria-label="Main" className="hidden min-w-0 items-center lg:flex">
          {NAV_LINKS.map((link) => {
            const isMenu = link.href === "/tools";
            const current = isActive(link.href);
            const lit = current || (isMenu && (menuOpen || TOOLS_ONLY.some(isActive)));
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                onPointerEnter={isMenu ? openMenu : scheduleClose}
                onPointerLeave={isMenu ? scheduleClose : undefined}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-sm font-medium outline-none transition-colors duration-200 hover:bg-(--vs-fill-hover) hover:text-heading focus-visible:ring-2 focus-visible:ring-primary 2xl:px-2.5",
                  link.wide ? "hidden xl:flex" : "flex",
                  lit ? "text-heading" : "text-subtle",
                  isMenu && "relative z-20"
                )}
              >
                {link.label}
                {link.badge && <span className="vs-tag-soft">{link.badge}</span>}
                {isMenu && <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", menuOpen && "rotate-180")} />}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {isAdmin && (
            <Link href="/admin" aria-label="Admin" title="Admin" className={cn(ICON_BUTTON, "hidden! lg:inline-flex!")}>
              <ShieldCheck className="h-4 w-4" />
            </Link>
          )}
          <Link href="/discord" aria-label="Discord" title="Discord" className={cn(ICON_BUTTON, "hidden! lg:inline-flex!")}>
            <DiscordIcon className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
            aria-label="Search"
            title="Search (⌘K)"
            className={cn(ICON_BUTTON, "hidden! sm:inline-flex!")}
          >
            <Search className="h-4 w-4" />
          </button>
          {!showsPricing && (
            <button type="button" onClick={() => setIsUpgradeOpen(true)} className="vs-btn h-8! gap-1.5 px-3 text-sm">
              <Rocket className="h-3.5 w-3.5" fill="currentColor" />
              <span>Upgrade</span>
            </button>
          )}
          <ProfileDropdown isPaywalled={isPaywalled} />
        </div>
        {/* The header's own share of the dark; the word that opened the menu sits above it. */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="header-dim"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-none absolute inset-0 z-10 hidden bg-black/50 dark:bg-black/60 lg:block"
            />
          )}
        </AnimatePresence>
      </header>

      {/* The page fades out under the bar. A bar of the page's own (.app-subbar)
          covers this and brings its own fade, so the two read as one. */}
      <div aria-hidden className="app-nav-fade" />

      {/* Tools mega menu: the page and the header go dark behind it, never blurred. */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="dim"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-none fixed inset-0 z-[35] hidden bg-black/50 dark:bg-black/60 lg:block"
            />
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: -8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.26, ease: EASE }}
              onPointerEnter={openMenu}
              onPointerLeave={scheduleClose}
              className="fixed left-5 top-(--app-nav-h) z-[46] hidden lg:block"
            >
              <MegaPanel columns={TOOLS_MENU} isActive={isActive} onNavigate={() => setMenuOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {showHeading ? (
        <div className="mx-auto w-full max-w-[1760px] px-4 pb-4 pt-6 md:px-5">
          {isHome ? (
            // Home opens straight on its films; the greeting is for screen readers.
            <div className="sr-only">
              <p suppressHydrationWarning>
                {greeting(justSignedIn)}
                {firstName(user) && <>, {firstName(user)}</>}
              </p>
              <h1>What will you create?</h1>
            </div>
          ) : isTools ? (
            <>
              <h1 className="vs-title text-[28px] leading-none text-heading sm:text-[40px]">Tools</h1>
              <p className="mt-2 text-sm text-subtle">Everything Verlab can do, in one place.</p>
            </>
          ) : (
            <h1 className={`vs-title text-[28px] leading-none text-heading sm:text-[40px] ${pathname === "/niches" ? "flex justify-center pt-4 sm:pt-8" : ""}`}>
              {pathname === "/niches" ? <Title3D name="niche-finder" text="Niche Finder" className="w-[min(74vw,470px)]" /> : resolvedHeading}
            </h1>
          )}
        </div>
      ) : (
        <div aria-hidden className="h-4 shrink-0 sm:h-6" />
      )}

      {!showsPricing && <UpgradeModal isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} />}
    </>
  );
}
