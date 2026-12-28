"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRightIcon, CaretDownIcon, MagnifyingGlassIcon, SidebarSimpleIcon, XIcon } from "@phosphor-icons/react";
import { AdminPulseCard, AdminPulseDot, useAdminPulse } from "@/components/admin/AdminPulseCard";
import { UserAvatar } from "@/components/admin/UserAvatar";
import { VerlabMark } from "@/components/brand/VerlabMark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { ADMIN_NAV_SECTIONS } from "@/lib/mock/nav";
import { cn } from "@/lib/utils";

const ROW =
  "group flex h-9 w-full shrink-0 items-center gap-3 rounded-[10px] px-2.5 text-[14px] font-medium leading-none tracking-[-0.01em] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/50";

const ICON_BUTTON =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-subtle outline-none transition-colors hover:bg-(--admin-side-row) hover:text-heading focus-visible:ring-2 focus-visible:ring-primary/50";

function isActive(href: string, pathname: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** The logo tile, the name and a small menu of ways out. */
function Workspace({ onNavigate }: { onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const leave = () => {
    setOpen(false);
    onNavigate();
  };
  return (
    <div ref={ref} className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-10 max-w-full items-center gap-2.5 rounded-[11px] pl-1.5 pr-2 outline-none transition-colors hover:bg-(--admin-side-row) focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <VerlabMark className="h-7 w-7 shrink-0" />
        <span className="truncate text-[15px] font-semibold tracking-[-0.02em] text-heading">Verlab Admin</span>
        <CaretDownIcon className={cn("h-4 w-4 shrink-0 text-subtle transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div className="admin-select-menu absolute left-0 top-[calc(100%+6px)] z-20 w-[210px] rounded-[16px] bg-(--admin-float) p-1.5 shadow-(--admin-menu-shadow)">
          <Link href="/" onClick={leave} className={cn(ROW, "text-heading hover:bg-(--admin-fill-strong)")}>
            <span className="flex-1">Open Verlab</span>
            <ArrowUpRightIcon className="h-4 w-4 text-subtle" aria-hidden="true" />
          </Link>
          <Link href="/admin/system" onClick={leave} className={cn(ROW, "text-heading hover:bg-(--admin-fill-strong)")}>
            System status
          </Link>
          <Link href="/admin/settings" onClick={leave} className={cn(ROW, "text-heading hover:bg-(--admin-fill-strong)")}>
            Admin settings
          </Link>
        </div>
      )}
    </div>
  );
}

export function AdminSidebar({
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapsed,
  onOpenSearch,
  email,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenSearch: () => void;
  email: string;
}) {
  const pathname = usePathname();
  const pulse = useAdminPulse();
  const [folded, setFolded] = useState<string[]>([]);
  const toggle = (label: string) => setFolded((now) => (now.includes(label) ? now.filter((l) => l !== label) : [...now, label]));

  return (
    <aside
      className={cn(
        "fixed inset-y-2 left-2 z-50 flex w-[264px] flex-col rounded-[20px] bg-(--admin-side) shadow-[inset_0_0_0_1px_var(--color-hairline)] transition-[transform,width] duration-200 md:sticky md:top-2 md:z-30 md:my-2 md:ml-2 md:h-[calc(100dvh-16px)] md:shrink-0 md:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-[calc(100%+16px)]",
        collapsed ? "md:w-[60px]" : "md:w-[248px]"
      )}
    >
      <div className={cn("flex shrink-0 items-center gap-1 p-2.5", collapsed && "md:flex-col md:gap-2")}>
        <div className={cn("flex min-w-0 flex-1", collapsed && "md:hidden")}>
          <Workspace onNavigate={onCloseMobile} />
        </div>
        <Link href="/admin" aria-label="Admin overview" className={cn("hidden", collapsed && "md:block")}>
          <VerlabMark className="h-8 w-8" />
        </Link>
        <button type="button" onClick={onToggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={cn(ICON_BUTTON, "hidden md:flex")}>
          <SidebarSimpleIcon className="h-[18px] w-[18px]" />
        </button>
        <button type="button" onClick={onCloseMobile} aria-label="Close menu" className={cn(ICON_BUTTON, "md:hidden")}>
          <XIcon className="h-[18px] w-[18px]" />
        </button>
      </div>

      <nav aria-label="Admin" className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-5 [mask-image:linear-gradient(180deg,#000_calc(100%-24px),transparent)] [scrollbar-width:none]">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenSearch();
          }}
          aria-label="Search the admin"
          title={collapsed ? "Search" : undefined}
          className={cn(ROW, "text-heading hover:bg-(--admin-side-row)", collapsed && "md:justify-center md:px-0")}
        >
          <MagnifyingGlassIcon className="h-[19px] w-[19px] shrink-0 text-subtle group-hover:text-heading" aria-hidden="true" />
          <span className={cn("flex-1 text-left", collapsed && "md:hidden")}>Search</span>
          <kbd className={cn("font-sans text-[12px] font-medium text-subtle", collapsed && "md:hidden")}>⌘K</kbd>
        </button>

        {ADMIN_NAV_SECTIONS.map((section) => {
          const closed = Boolean(section.label && folded.includes(section.label)) && !collapsed;
          return (
            <div key={section.label ?? "root"} className={cn(section.label && "mt-3 border-t border-hairline pt-2.5")}>
              {section.label && (
                <button
                  type="button"
                  onClick={() => toggle(section.label!)}
                  aria-expanded={!closed}
                  className={cn(
                    "flex h-8 w-full items-center justify-between rounded-[9px] px-2.5 text-[13px] font-medium text-subtle outline-none transition-colors hover:text-heading focus-visible:ring-2 focus-visible:ring-primary/50",
                    collapsed && "md:hidden"
                  )}
                >
                  {section.label}
                  <CaretDownIcon className={cn("h-3.5 w-3.5 transition-transform", closed && "-rotate-90")} aria-hidden="true" />
                </button>
              )}
              <div className={cn("grid transition-[grid-template-rows] duration-200", closed ? "grid-rows-[0fr]" : "grid-rows-[1fr]")} inert={closed}>
                <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden">
                  {section.items.map((item) => {
                    const active = isActive(item.href, pathname);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onCloseMobile}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          ROW,
                          collapsed && "md:justify-center md:px-0",
                          active ? "bg-(--admin-side-row) text-heading" : "text-heading hover:bg-(--admin-side-row)"
                        )}
                      >
                        <item.icon weight={active ? "fill" : "regular"} className={cn("h-[19px] w-[19px] shrink-0 transition-colors", active ? "text-heading" : "text-subtle group-hover:text-heading")} aria-hidden="true" />
                        <span className={cn("truncate leading-5", collapsed && "md:hidden")}>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className={cn("flex shrink-0 flex-col gap-2 p-2.5", collapsed && "md:items-center")}>
        {/* How the app is doing: problems first, then growth. */}
        <div className={cn(collapsed && "md:hidden")}>
          <AdminPulseCard state={pulse} onNavigate={onCloseMobile} />
        </div>
        <div className={cn("hidden", collapsed && "md:block")}>
          <AdminPulseDot state={pulse} />
        </div>
        <Link
          href="/"
          onClick={onCloseMobile}
          title={collapsed ? "Open Verlab" : undefined}
          className={cn(ROW, "h-10 rounded-[12px] text-heading shadow-[inset_0_0_0_1px_var(--color-hairline)] hover:bg-(--admin-side-row)", collapsed && "md:w-10 md:justify-center md:px-0")}
        >
          <span className={cn("flex-1", collapsed && "md:hidden")}>Open Verlab</span>
          <ArrowUpRightIcon className="h-4 w-4 text-subtle" aria-hidden="true" />
        </Link>
        <div className={cn("flex items-center gap-2.5 pl-1", collapsed && "md:flex-col md:pl-0")} title={email || undefined}>
          <UserAvatar name={email || "Admin"} you size="sm" />
          <span className={cn("min-w-0 flex-1 truncate text-[13px] font-medium text-heading", collapsed && "md:hidden")}>{email || "Admin"}</span>
          <ThemeToggle className="h-9 w-9 shrink-0 rounded-[10px]! border-0 bg-transparent text-subtle hover:bg-(--admin-side-row) hover:text-heading" />
        </div>
      </div>
    </aside>
  );
}
