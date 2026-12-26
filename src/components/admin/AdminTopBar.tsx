"use client";

import { Menu, Search } from "lucide-react";
import { VerlabMark } from "@/components/brand/VerlabMark";

const ROUND =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--vs-grey) text-heading transition-colors hover:bg-(--vs-grey-hover)";

/** Phones only: the sidebar holds all of this on a bigger screen. */
export function AdminTopBar({ onMenuClick, onOpenSearch }: { onMenuClick: () => void; onOpenSearch: () => void }) {
  return (
    <header className="flex h-16 items-center justify-between md:hidden">
      <button type="button" onClick={onMenuClick} aria-label="Open menu" className={ROUND}>
        <Menu className="h-[18px] w-[18px]" />
      </button>
      <VerlabMark className="h-8 w-8" />
      <button type="button" onClick={onOpenSearch} aria-label="Search the admin" className={ROUND}>
        <Search className="h-[18px] w-[18px]" />
      </button>
    </header>
  );
}
