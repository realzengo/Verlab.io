"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { MegaPanel } from "@/components/dashboard/MegaPanel";
import { TOOLS_MENU } from "@/lib/mock-data";
import { APP_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/#faq" },
];

// How long the mega menu stays up after the pointer leaves it.
const CLOSE_DELAY_MS = 140;
const EASE = [0.2, 0.8, 0.2, 1] as const;

export function Nav() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openMega = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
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
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[120] flex h-[52px] items-center gap-1 px-4 transition-[background-color,backdrop-filter] duration-300 sm:px-5",
          megaOpen ? "bg-white dark:bg-black" : isScrolled ? "bg-white/85 backdrop-blur-xl" : "bg-transparent",
          mobileOpen && "bg-white! dark:bg-black!",
        )}
      >
        <Link href="/" onClick={() => setMobileOpen(false)} className="mr-3 flex shrink-0 items-center" aria-label="Verlab Studio">
          <Image src="/logo-full-light.png" alt="Verlab Studio" width={600} height={178} priority className="h-8 w-auto dark:hidden" />
          <Image src="/verlab-studio-logo-white.png" alt="Verlab Studio" width={1600} height={474} sizes="140px" priority className="hidden h-8 w-auto dark:block" />
        </Link>

        <nav aria-label="Main" className="hidden items-center md:flex">
          {NAV_LINKS.map((link) => {
            const mega = link.label === "Features";
            const active = pathname === link.href || (mega && megaOpen);
            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavLinkClick(e, link.href)}
                onPointerEnter={mega ? openMega : scheduleClose}
                onPointerLeave={mega ? scheduleClose : undefined}
                className={cn(
                  "flex h-8 items-center rounded-lg px-2.5 text-sm font-medium tracking-[0.1px] transition-colors duration-300 hover:bg-(--vs-fill-hover) hover:text-heading",
                  active ? "text-heading" : "text-subtle",
                  mega && "relative z-20",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/login" className="vs-btn-glass hidden! h-8 px-3.5 text-sm sm:inline-flex!">
            Sign in
          </Link>
          <Link href="/pricing" className="vs-btn hidden! h-8 px-3.5 text-sm sm:inline-flex!">
            Get Started
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-[10px] text-heading outline-none active:bg-(--vs-fill) md:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {/* The header's own share of the dark; the word that opened the menu sits above it. */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              key="header-dim"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="pointer-events-none absolute inset-0 z-10 hidden bg-black/50 dark:bg-black/60 md:block"
            />
          )}
        </AnimatePresence>
      </header>

      {/* Features mega menu: the page and the header go dark behind it, never blurred. */}
      <AnimatePresence>
        {megaOpen && (
          <>
            <motion.div
              key="dim"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="pointer-events-none fixed inset-0 z-[110] hidden bg-black/50 dark:bg-black/60 md:block"
            />
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: -8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: EASE }}
              style={{ transformOrigin: "20% 0" }}
              onPointerEnter={openMega}
              onPointerLeave={scheduleClose}
              className="fixed left-4 top-[52px] z-[122] hidden pt-1 md:block"
            >
              <MegaPanel columns={TOOLS_MENU} hrefPrefix={APP_URL} onNavigate={() => setMegaOpen(false)} />
            </motion.div>
          </>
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
            <div aria-hidden className="h-[52px] shrink-0" />
            <div className="flex flex-1 flex-col justify-center px-6">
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
                    className="flex items-center justify-between gap-4 border-b border-(--vs-line-soft) py-5"
                  >
                    <span className="vs-title text-3xl text-heading">{link.label}</span>
                    <ArrowUpRight size={20} className="shrink-0 text-subtle" />
                  </Link>
                </motion.div>
              ))}
            </div>
            <div className="shrink-0 border-t border-(--vs-line-soft) p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <Link href="/pricing" onClick={() => setMobileOpen(false)} className="vs-btn flex! h-12 w-full text-base">
                Get Started
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
