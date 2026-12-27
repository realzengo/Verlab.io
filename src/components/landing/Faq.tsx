"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { VerifiedBadge } from "@/components/landing/VerifiedBadge";
import { FAQ_ITEMS } from "@/lib/mock/faq";
import type { FaqItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Faq({
  items = FAQ_ITEMS,
  heading = "Frequently asked questions",
  subheading = "Everything you need to know to understand how the platform works, all in one place.",
  backgroundClassName = "bg-transparent",
}: {
  items?: FaqItem[];
  heading?: string;
  subheading?: string;
  backgroundClassName?: string;
} = {}) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section id="faq" className={cn("w-full", backgroundClassName)}>
      <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
        <div className="text-center">
          <VerifiedBadge label="FAQ" className="mb-5 sm:mb-6" />
          <h2 className="vs-title vs-title-fade text-heading text-[30px] leading-[1.04] sm:text-[44px] lg:text-[56px]">
            {heading === "Frequently asked questions" ? (
              <>
                <span className="sm:hidden">
                  Frequently
                  <br />
                  asked questions
                </span>
                <span className="hidden sm:inline">Frequently asked questions</span>
              </>
            ) : (
              heading
            )}
          </h2>
          {subheading ? (
            <p className="mx-auto mt-3 max-w-sm text-balance text-base text-subtle sm:mt-4 sm:max-w-md">{subheading}</p>
          ) : null}
        </div>

        <div className="mx-auto mt-8 grid w-full max-w-[88rem] grid-cols-1 gap-3.5 sm:mt-12 sm:grid-cols-2 sm:gap-3">
          {items.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="h-fit overflow-hidden rounded-[18px] bg-[#f6f7f8] transition-colors duration-200 hover:bg-[#f1f2f4]"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 py-4 pl-5 pr-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary rounded-[18px] sm:py-5 sm:pl-6 sm:pr-5"
                >
                  <span className="text-[15px] font-semibold text-heading sm:text-base">{item.question}</span>
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-heading shadow-[0_1px_3px_rgba(12,12,12,0.1)] transition-transform duration-300 ease-out",
                      isOpen && "rotate-45"
                    )}
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                  </span>
                </button>
                <div
                  className={cn(
                    "grid transition-all duration-300 ease-in-out",
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 pb-4 text-sm leading-[1.65] text-body sm:px-6 sm:pb-5 sm:text-[15px]">
                      {item.answer}
                      {item.link && (
                        <>
                          {" "}
                          <Link
                            href={item.link.href}
                            className="font-medium text-heading underline decoration-heading/25 underline-offset-[3px] transition-colors hover:decoration-heading"
                          >
                            {item.link.label}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
