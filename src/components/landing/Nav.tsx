"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { MegaPanel } from "@/components/dashboard/MegaPanel";
import { TOOLS_MENU } from "@/lib/mock-data";
import { APP_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/lib/announcements";
import { SiteAnnouncement } from "./site/SiteAnnouncement";
import "./site/site.css";

const NAV_LINKS = [
  { label: "Tools", href: "/#tools" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/#faq" },
];

// How long the mega menu stays up after the pointer leaves it.
const CLOSE_DELAY_MS = 140;
const EASE = [0.2, 0.8, 0.2, 1] as const;

const NO_ANNOUNCEMENTS: Announcement[] = [];

/** The site's top bar. It takes the tone of the section passing under it:
 * dark over the dark stages (`data-tone="dark"`), white over the rest. */
export function Nav({
  announcements = NO_ANNOUNCEMENTS,
  startDark = false,
}: {
  /** What is switched on in the admin. Empty most of the time. */
  announcements?: Announcement[];
  /** The page opens on a dark stage, so the first paint is dark too. */
  startDark?: boolean;
} = {}) {
  const pathname = usePathname();
  const bar = useRef<HTMLElement>(null);
  const [overDark, setOverDark] = useState(startDark);
  const [atTop, setAtTop] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(64);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openMega = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenuTop(bar.current?.getBoundingClientRect().bottom ?? 64);
    setMegaOpen(true);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMegaOpen(false), CLOSE_DELAY_MS);
  };
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);
  useEffect(() => {
    if (!megaOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMegaOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [megaOpen]);

  // Next's client-side router only scrolls on an actual pathname change --
  // clicking a "/#section" link while already on "/" leaves the hash in the
  // URL but never scrolls. Do it ourselves when we're already home.
  const handleNavLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("/#") || pathname !== "/") return;
    const id = href.slice(2);
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    setMegaOpen(false);
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.pushState(null, "", href);
  };

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = (bar.current?.getBoundingClientRect().top ?? 0) + 32;
      const under = (tone: string) =>
        Array.from(document.querySelectorAll(`[data-tone='${tone}']`)).some((el) => {
          const box = el.getBoundingClientRect();
          return box.top <= line && box.bottom > line;
        });
      // A light part inside a dark stage wins.
      setAtTop(window.scrollY < 24);
      setOverDark(under("dark") && !under("light"));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);
  // The phone menu is a white page, so the bar over it is white too.
  const dark = overDark && !mobileOpen;

  // Full-page takeover locks the page underneath.
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  return (
    <>
      <SiteAnnouncement announcements={announcements} />
      <header ref={bar} data-dark={dark} data-top={atTop} className="st-header sticky top-0 z-[120] -mb-16 h-16 shrink-0">
        <div className="mx-auto flex h-full max-w-[1328px] items-center justify-between px-4 sm:px-6">
          <Link href="/" onClick={() => setMobileOpen(false)} className="relative flex shrink-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label="Verlab Studio">
            {/* Two prints of one file, so nothing moves: only the letters change colour. */}
            <Image src="/verlab-studio-logo.png" alt="" width={1200} height={356} sizes="160px" priority className="h-8 w-auto sm:h-9" />
            <Image src="/verlab-studio-logo-on-dark.png" alt="" width={1200} height={356} sizes="160px" priority className={cn("absolute inset-0 h-8 w-auto max-w-none sm:h-9 transition-opacity duration-150", !dark && "opacity-0")} />
          </Link>

          <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => {
              const mega = link.label === "Tools";
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavLinkClick(e, link.href)}
                  onPointerEnter={mega ? openMega : scheduleClose}
                  onPointerLeave={mega ? scheduleClose : undefined}
                  className="st-link flex h-10 items-center px-4 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {link.label}
                  {mega && <ChevronDown aria-hidden className={cn("-mr-1 ml-1 h-4 w-4 opacity-60 transition-transform duration-300", megaOpen && "rotate-180")} />}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {/* Both sets are in the page; the mark on <html> picks one before the first paint. */}
            <div className="hidden items-center gap-2 sm:flex sm:[[data-signed-in]_&]:hidden">
              <Link href="/login" className="st-ghost flex h-10 items-center px-4 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Sign in
              </Link>
              <Link href="/pricing" className="vs-btn h-10 px-4 text-[14px]">
                Get Started
              </Link>
            </div>
            <div className="hidden sm:[[data-signed-in]_&]:block">
              <a href={APP_URL} className="vs-btn h-10 gap-1.5 px-4 text-[14px]">
                Open Verlab
                <ArrowRight aria-hidden className="h-4 w-4" />
              </a>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              className="st-ghost flex h-10 w-10 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Features mega menu: the page behind it stays exactly as it is. */}
      <AnimatePresence>
        {megaOpen && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: EASE }}
            style={{ transformOrigin: "50% 0", x: "-50%", top: menuTop }}
            onPointerEnter={openMega}
            onPointerLeave={scheduleClose}
            className="fixed left-1/2 z-[122] hidden pt-3 md:block"
          >
            <MegaPanel columns={TOOLS_MENU} hrefPrefix={APP_URL} onNavigate={() => setMegaOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="fixed inset-0 z-[115] flex flex-col bg-white md:hidden dark:bg-black"
          >
            <div aria-hidden className="h-[84px] shrink-0" />
            <div className="flex flex-1 flex-col px-4">
              {NAV_LINKS.map((link, index) => (
                <motion.div
                  key={link.label}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.08 + index * 0.06, ease: EASE }}
                >
                  <Link
                    href={link.href}
                    onClick={(e) => {
                      handleNavLinkClick(e, link.href);
                      setMobileOpen(false);
                    }}
                    className="flex items-center justify-between gap-4 border-b border-(--vs-line-soft) py-4"
                  >
                    <span className="st-title text-[24px] text-heading">{link.label}</span>
                    <ArrowUpRight size={20} className="shrink-0 text-subtle" />
                  </Link>
                </motion.div>
              ))}
            </div>
            <div className="shrink-0 border-t border-(--vs-line-soft) p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <div className="grid grid-cols-2 gap-2.5 [[data-signed-in]_&]:hidden">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="flex h-12 items-center justify-center rounded-[12px] bg-[#f1f2f4] text-base font-medium text-heading outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  Sign in
                </Link>
                <Link href="/pricing" onClick={() => setMobileOpen(false)} className="vs-btn flex! h-12 w-full text-base">
                  Get Started
                </Link>
              </div>
              <div className="hidden [[data-signed-in]_&]:block">
                <a href={APP_URL} className="vs-btn flex! h-12 w-full gap-2 text-base">
                  Open Verlab
                  <ArrowRight aria-hidden className="h-[18px] w-[18px]" />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
