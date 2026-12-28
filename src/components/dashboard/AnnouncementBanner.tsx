"use client";

import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cleanAppPath, useAppPathname } from "@/lib/client/app-pathname";
import { ArrowRight, X } from "lucide-react";
import { DEFAULT_CTA_LABEL, isExternalHref, safeCtaHref, type Announcement } from "@/lib/announcements";
import { cn } from "@/lib/utils";

// Ids the user closed, newest last. Per browser: a new announcement gets a new
// id, so closing one never hides the next.
const DISMISSED_KEY = "verlab-dismissed-announcements";
const DISMISSED_MAX = 50;
// Past this (~24.8 days) setTimeout fires at once, so later expiries wait for a reload.
const MAX_TIMER_MS = 2_147_483_647;

const dismissListeners = new Set<() => void>();

function subscribeDismissed(listener: () => void) {
  dismissListeners.add(listener);
  // Closed in another tab.
  const onStorage = (event: StorageEvent) => {
    if (event.key === DISMISSED_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    dismissListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readDismissed(): string {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) ?? "";
  } catch {
    return "";
  }
}

// null while rendering on the server and hydrating: nothing is known about
// this browser yet, so the bar stays folded instead of flashing a closed one.
function readDismissedOnServer(): null {
  return null;
}

function parseIds(raw: string): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function rememberDismissed(id: string) {
  const ids = parseIds(readDismissed()).filter((existing) => existing !== id);
  ids.push(id);
  try {
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(ids.slice(-DISMISSED_MAX)));
  } catch {
    // Private mode or full storage: the banner still hides it for this session.
  }
  dismissListeners.forEach((listener) => listener());
}

// Screens sized to the viewport, where a bar above would push their bottom
// edge off screen: a clip project (processing, then the editor).
function isFullHeightScreen(pathname: string, searchParams: { has(name: string): boolean }): boolean {
  const path = cleanAppPath(pathname);
  return path.startsWith("/clipping") && searchParams.has("project");
}

/**
 * The bar at the top of the app: the newest live announcement this browser
 * hasn't closed. It folds open after hydration (closed ids only exist in
 * localStorage) and folds shut on close, on expiry, and on full-height screens.
 */
export function AnnouncementBanner({ announcements }: { announcements: Announcement[] }) {
  if (announcements.length === 0) return null;
  // useSearchParams wants a Suspense boundary of its own on static routes.
  return (
    <Suspense fallback={null}>
      <AnnouncementSlot announcements={announcements} />
    </Suspense>
  );
}

/** The newest live announcement this browser hasn't closed, and how to close it.
 * `folded` hides the bar without closing anything. Shared with the site's bar. */
export function useCurrentAnnouncement(announcements: Announcement[], folded = false) {
  const stored = useSyncExternalStore(subscribeDismissed, readDismissed, readDismissedOnServer);
  // Also kept here, so a close holds even when storage can't be written.
  const [closedIds, setClosedIds] = useState<string[]>([]);
  const [expiredIds, setExpiredIds] = useState<string[]>([]);

  // A session can outlive an offer: fold each one away when it ends.
  useEffect(() => {
    const timers = announcements.flatMap((announcement) => {
      if (!announcement.expiresAt) return [];
      const delay = Date.parse(announcement.expiresAt) - Date.now();
      if (Number.isNaN(delay) || delay > MAX_TIMER_MS) return [];
      return [setTimeout(() => setExpiredIds((ids) => [...ids, announcement.id]), Math.max(0, delay))];
    });
    return () => timers.forEach(clearTimeout);
  }, [announcements]);

  let current: Announcement | null = null;
  if (stored !== null && !folded) {
    const hidden = new Set([...parseIds(stored), ...closedIds, ...expiredIds]);
    current = announcements.find((announcement) => !hidden.has(announcement.id)) ?? null;
  }

  // The last one stays rendered while the bar folds shut.
  const [shown, setShown] = useState<Announcement | null>(null);
  if (current && current !== shown) setShown(current);

  function dismiss(id: string) {
    setClosedIds((ids) => [...ids, id]);
    rememberDismissed(id);
  }

  return { open: current !== null, announcement: current ?? shown, dismiss };
}

function AnnouncementSlot({ announcements }: { announcements: Announcement[] }) {
  const pathname = useAppPathname();
  const searchParams = useSearchParams();
  const { open, announcement, dismiss } = useCurrentAnnouncement(announcements, isFullHeightScreen(pathname, searchParams));

  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows] duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
      )}
    >
      <div className="min-h-0 overflow-hidden" inert={!open}>
        {announcement && <AnnouncementBar announcement={announcement} onDismiss={() => dismiss(announcement.id)} />}
      </div>
    </div>
  );
}

// Verlab's announcement: one blue card with the light of the Pro plan head,
// a slanted tag, and a white button.
const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70";

/** "4d 04:51:46" / "04:51:46" until `expiresAt`; null with no end date or once it has passed. */
export function formatCountdown(msLeft: number): string | null {
  if (!(msLeft > 0)) return null;
  const total = Math.floor(msLeft / 1000);
  const days = Math.floor(total / 86_400);
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(Math.floor((total % 86_400) / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
  return days > 0 ? `${days}d ${clock}` : clock;
}

/** Ticks once a second while there's an end date. Starts empty, so server and first client render agree. */
function useCountdown(expiresAt: string | null): string | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [expiresAt]);
  if (!expiresAt || now === null) return null;
  return formatCountdown(Date.parse(expiresAt) - now);
}

/** The bar itself, without any state. Also the admin page's preview. */
export function AnnouncementBar({ announcement, onDismiss }: { announcement: Announcement; onDismiss?: () => void }) {
  const isPromo = announcement.kind === "promo";
  const href = safeCtaHref(announcement.ctaHref);
  const label = announcement.ctaLabel?.trim() || DEFAULT_CTA_LABEL;
  const countdown = useCountdown(announcement.expiresAt);

  return (
    <aside aria-label={isPromo ? "Offer" : "Product update"} className="relative w-full bg-(--vs-canvas,transparent) px-3 pt-2 text-white sm:px-4">
      <div className="announce-in relative isolate flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 overflow-hidden rounded-[14px] bg-[#1a4bff] bg-[url(/images/plans/pro.webp)] bg-[length:160%_auto] bg-center py-2.5 pl-3.5 pr-12 text-sm leading-5 sm:flex-nowrap sm:justify-center sm:py-2 sm:pl-12">
        {/* The tag is extra context; on phones the message alone keeps the bar to two lines. */}
        <span className="hidden h-6 -skew-x-12 items-center rounded-[5px] bg-white px-2 text-xs font-bold uppercase text-[#1a4bff] sm:inline-flex">
          <span className="skew-x-12">{isPromo ? "Offer" : "New"}</span>
        </span>
        <span className="min-w-0 basis-full font-semibold tracking-[-0.01em] sm:basis-auto">{announcement.message}</span>
        {countdown && (
          <span className="flex h-8 items-center whitespace-nowrap rounded-[9px] bg-black/25 px-2.5 sm:h-auto sm:rounded-[7px] sm:px-2 sm:py-0.5 text-[13px] font-semibold tabular-nums" aria-label={`Ends in ${countdown}`}>
            {countdown}
          </span>
        )}
        {href && (
          <CtaLink href={href} className={cn("inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[9px] bg-white px-3 text-[13px] font-semibold text-[#0c0c0c] transition-colors duration-150 hover:bg-[#e9eefc]", FOCUS_RING)}>
            {label}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </CtaLink>
        )}
        {onDismiss && (
          <button type="button" onClick={onDismiss} aria-label="Dismiss announcement" className={cn("absolute right-2 top-2 flex h-8 w-8 sm:right-2.5 sm:top-1/2 sm:-translate-y-1/2 items-center justify-center rounded-[9px] text-white/80 transition-colors duration-150 hover:bg-black/20 hover:text-white", FOCUS_RING)}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
}

function CtaLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (isExternalHref(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
