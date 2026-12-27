"use client";

import { useState, type ReactNode } from "react";
import { BLOG_CATEGORIES, type BlogCategory } from "@/content/blog/types";
import { cn } from "@/lib/utils";

/** Every article stays in the page for search engines; the chips only hide. */
export function BlogGrid({ cards }: { cards: { slug: string; category: BlogCategory; card: ReactNode }[] }) {
  const [category, setCategory] = useState<BlogCategory | "All">("All");
  return (
    <>
      <div role="group" aria-label="Topics" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {(["All", ...BLOG_CATEGORIES] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={category === name}
            onClick={() => setCategory(name)}
            className={cn(
              "h-10 shrink-0 rounded-[12px] px-[18px] text-[15px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              category === name ? "bg-[#0a0b0d] text-white" : "bg-[#f1f2f4] text-heading hover:bg-[#e8eaee]",
            )}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mt-8 grid gap-x-6 gap-y-12 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((item) => (
          <div key={item.slug} hidden={category !== "All" && category !== item.category}>
            {item.card}
          </div>
        ))}
      </div>
    </>
  );
}
