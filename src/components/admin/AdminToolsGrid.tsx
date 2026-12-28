import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type StatusTone = "default" | "success" | "warning" | "danger";

// Status is a word plus a dot; the dot only ever means state.
const DOT: Record<StatusTone, string> = {
  default: "bg-(--viz-neutral)",
  success: "bg-(--viz-good)",
  warning: "bg-(--viz-warning)",
  danger: "bg-(--viz-critical)",
};

export interface AdminToolCardData {
  label: string;
  href: string;
  icon: Icon;
  description: string;
  badge?: string;
  badgeTone?: StatusTone;
}

export function AdminToolsGrid({ items }: { items: AdminToolCardData[] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
      {items.map((item) => (
        <li key={item.href} className="border-b border-hairline">
          <Link
            href={item.href}
            className="group -mx-2 my-1 flex min-w-0 items-center gap-3.5 rounded-[14px] p-2 outline-none transition-colors hover:bg-(--admin-fill) focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <span className="admin-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] text-heading">
              <item.icon weight="fill" className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold leading-5 tracking-[-0.015em] text-heading">{item.label}</span>
              <span className="block truncate text-[13px] leading-5 text-subtle">{item.description}</span>
            </span>
            {item.badge && (
              <span className="hidden shrink-0 items-center gap-1.5 text-[13px] text-body sm:flex">
                <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOT[item.badgeTone ?? "default"])} aria-hidden="true" />
                {item.badge}
              </span>
            )}
            <ChevronRight className="h-4 w-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
