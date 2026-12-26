"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CreditCard, Plug, ShieldCheck, UserRound, Zap, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { hasActiveSubscription } from "@/lib/subscription-status";
import { cn } from "@/lib/utils";

interface NavEntry {
  label: string;
  href: string;
}

const TAB_ICONS: Record<string, LucideIcon> = {
  "/settings": UserRound,
  "/settings/subscription": CreditCard,
  "/settings/credits": Zap,
  "/settings/security": ShieldCheck,
  "/settings/mcp": Plug,
};

const ALL_TABS: NavEntry[] = [
  { label: "Account", href: "/settings" },
  { label: "Subscription", href: "/settings/subscription" },
  { label: "Credits", href: "/settings/credits" },
  { label: "Security", href: "/settings/security" },
  { label: "Connected apps", href: "/settings/mcp" },
];

// An account without an active plan has nothing to manage on Credits or
// Connected apps (tools need a plan). Account, Subscription (which offers
// "View plans" when there's no plan) and Security stay reachable regardless.
// Tabs start restricted (fail closed) so a paywalled account never gets a
// flash of tabs it shouldn't see while the profile loads.
const RESTRICTED_TABS: NavEntry[] = [
  { label: "Account", href: "/settings" },
  { label: "Subscription", href: "/settings/subscription" },
  { label: "Security", href: "/settings/security" },
];
const RESTRICTED_PATHS = new Set(RESTRICTED_TABS.map((tab) => tab.href));

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [hasAccess, setHasAccess] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("subscription_status, subscription_current_period_end")
        .eq("id", user.id)
        .single();

      if (cancelled) return;
      setHasAccess(hasActiveSubscription(profile));
      setChecked(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (checked && !hasAccess && !RESTRICTED_PATHS.has(pathname)) {
      router.replace("/settings");
    }
  }, [checked, hasAccess, pathname, router]);

  const tabs = checked && hasAccess ? ALL_TABS : RESTRICTED_TABS;

  return (
    <div className="text-heading">
      <div className="mx-auto w-full max-w-[1120px] pb-16 pt-2 sm:pt-6">
        <h1 className="vs-title text-[28px] leading-none text-heading sm:text-[40px]">Settings</h1>

        <div className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
        <nav
          aria-label="Settings"
          className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:sticky lg:top-[calc(var(--app-nav-h)+24px)] lg:flex-col lg:self-start lg:rounded-[20px] lg:border lg:border-(--vs-line-soft) lg:bg-(--vs-panel) lg:p-2"
        >
          {tabs.map((tab) => {
            const active = pathname === tab.href;
            const Icon = TAB_ICONS[tab.href];
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-(--vs-fill-hover) text-heading"
                    : "text-subtle hover:bg-(--vs-fill) hover:text-heading"
                )}
              >
                {Icon && <Icon className={cn("h-[18px] w-[18px]", active && "text-primary")} strokeWidth={1.75} />}
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
