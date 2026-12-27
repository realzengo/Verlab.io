"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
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

/** The site's top bar: wide and bare at the top of the page, a white card that
 * draws in from both sides once the page moves. */
export function Nav() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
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

  // One threshold flips one boolean; the CSS transition plays the whole move, so
  // the bar always takes the same half second to draw in, however fast the scroll.
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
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
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[120] flex justify-center pt-4 sm:pt-5">
        <div
          className={cn(
            "vs-bar pointer-events-auto relative flex items-center justify-between",
            isScrolled ? "is-card h-[60px] w-[92%] max-w-[1024px] pl-3.5 pr-2.5 lg:w-[80%]" : "h-[60px] w-full max-w-[1400px] px-5 sm:px-10",
            mobileOpen && "shadow-none!",
          )}
        >
          <Link href="/" onClick={() => setMobileOpen(false)} className="relative flex shrink-0 items-center" aria-label="Verlab Studio">
            <Image
              src="/verlab-studio-logo.png"
              alt="Verlab Studio"
              width={1600}
              height={474}
              sizes="160px"
              priority
              className="h-9 w-auto sm:h-10"
            />
          </Link>

          <nav aria-label="Main" onPointerLeave={() => setHovered(null)} className="absolute left-1/2 hidden -translate-x-1/2 items-center md:flex">
            {NAV_LINKS.map((link) => {
              const mega = link.label === "Features";
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavLinkClick(e, link.href)}
                  onPointerEnter={(e) => {
                    setHovered(link.label);
                    if (mega) openMega(e);
                    else scheduleClose();
                  }}
                  onPointerLeave={mega ? scheduleClose : undefined}
                  className="relative flex h-10 items-center rounded-[10px] px-4 text-[16px] font-medium tracking-[-0.01em] text-heading outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {/* One soft plate slides from word to word under the pointer. */}
                  {hovered === link.label && (
                    <motion.span
                      layoutId="nav-plate"
                      aria-hidden
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      className="absolute inset-0 -z-10 rounded-[10px] bg-[#f1f2f4]"
                    />
                  )}
                  {link.label}
                  {mega && <ChevronDown aria-hidden className={cn("-mr-1 ml-1 h-4 w-4 opacity-60 transition-transform duration-300", megaOpen && "rotate-180")} />}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <Link
              href="/login"
              className="hidden h-10 items-center rounded-[10px] px-4 text-[15px] font-medium text-heading outline-none transition-colors duration-300 hover:bg-[#f1f2f4] focus-visible:ring-2 focus-visible:ring-primary sm:flex"
            >
              Sign in
            </Link>
            <Link href="/pricing" className="vs-btn hidden! h-10 px-4 text-[15px] sm:inline-flex!">
              Get Started
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              className="flex h-10 w-10 items-center justify-center rounded-[10px] text-heading outline-none active:bg-[#f1f2f4] md:hidden"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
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
            style={{ transformOrigin: "50% 0", x: "-50%" }}
            onPointerEnter={openMega}
            onPointerLeave={scheduleClose}
            className="fixed left-1/2 top-[80px] z-[122] hidden pt-2 md:block"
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
            <div className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-(--vs-line-soft) p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <Link href="/login" onClick={() => setMobileOpen(false)} className="flex h-12 items-center justify-center rounded-[12px] bg-[#f1f2f4] text-base font-medium text-heading outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Sign in
              </Link>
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
