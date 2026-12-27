"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Phones only: the way in, always under the thumb. It comes once the hero's
 * own buttons are gone and leaves when the footer brings its own. */
export function PhoneBar() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const footer = document.querySelector("footer")?.getBoundingClientRect().top ?? Infinity;
      setShown(window.scrollY > 520 && footer > window.innerHeight);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      inert={!shown}
      className={cn(
        "fixed inset-x-0 bottom-0 z-[110] flex items-center justify-between gap-3 bg-[#01040c] px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-transform duration-300 ease-out sm:hidden",
        !shown && "translate-y-full",
      )}
    >
      <p className="min-w-0">
        <span className="block truncate text-[14px] font-semibold leading-5 max-[359px]:text-[13px] text-white">Start your faceless page</span>
        <span className="block text-[12px] leading-4 text-white/60">Cancel anytime</span>
      </p>
      <Link href="/pricing" className="vs-btn h-10 shrink-0 rounded-[11px]! px-5 text-[14px] max-[359px]:px-3.5">
        Get Started
      </Link>
    </div>
  );
}
