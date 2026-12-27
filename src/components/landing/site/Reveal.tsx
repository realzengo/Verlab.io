"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

/** Rises into place the first time it is seen. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion();
  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** A section's words: the title, one line under it, and what to press. */
export function SiteTitle({ children, text, action, dark }: { children: ReactNode; text?: string; action?: ReactNode; dark?: boolean }) {
  return (
    <Reveal className="mx-auto flex max-w-[820px] flex-col items-center px-4 text-center">
      <h2 className={dark ? "st-title st-h2 text-white" : "st-title st-h2 text-heading"}>{children}</h2>
      {text && <p className={`mt-3 max-w-[330px] text-balance text-[15px] leading-[1.55] sm:mt-4 sm:max-w-[540px] sm:text-[18px] ${dark ? "text-white/64" : "text-body"}`}>{text}</p>}
      {action && <div className="mt-5 w-full sm:mt-7 sm:w-auto [&>a]:w-full sm:[&>a]:w-auto">{action}</div>}
    </Reveal>
  );
}
