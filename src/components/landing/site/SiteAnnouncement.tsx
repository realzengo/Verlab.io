"use client";

import { ArrowRight, X } from "lucide-react";
import { useCurrentAnnouncement } from "@/components/dashboard/AnnouncementBanner";
import { DEFAULT_CTA_LABEL, isExternalHref, safeCtaHref, type Announcement } from "@/lib/announcements";
import { APP_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";

// Paths that live on this site. Any other path in an announcement is the app's.
const SITE_PATHS = ["/mcp", "/pricing", "/blog", "/affiliates", "/contact", "/legal", "/script-bending"];

function siteHref(href: string | null): string | null {
  const safe = safeCtaHref(href);
  if (!safe || isExternalHref(safe)) return safe;
  return SITE_PATHS.some((path) => safe === path || safe.startsWith(`${path}/`)) ? safe : `${APP_URL}${safe}`;
}

/** The line above the header. It exists only while an announcement is switched
 * on in /admin/announcements, and stays closed for whoever closes it. */
export function SiteAnnouncement({ announcements }: { announcements: Announcement[] }) {
  const { open, announcement, dismiss } = useCurrentAnnouncement(announcements);
  if (!announcement) return null;
  const href = siteHref(announcement.ctaHref);

  return (
    <div data-tone="dark" className={cn("relative z-[121] grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
      <div className="min-h-0 overflow-hidden" inert={!open}>
        <div className="st-bar relative flex min-h-10 items-center justify-center py-2 pl-4 pr-12 text-[13px] font-medium">
          <p className="flex min-w-0 flex-wrap items-center justify-center gap-x-2.5 text-center text-white/85">
            {announcement.message}
            {href && (
              <a
                href={href}
                {...(isExternalHref(href) && !href.startsWith(APP_URL) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex items-center gap-1 rounded text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6db6ff]"
              >
                {announcement.ctaLabel ?? DEFAULT_CTA_LABEL}
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </a>
            )}
          </p>
          <button
            type="button"
            onClick={() => dismiss(announcement.id)}
            aria-label="Close the announcement"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[9px] text-white/60 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#6db6ff] sm:right-4"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
