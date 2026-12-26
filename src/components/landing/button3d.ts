import type { CSSProperties } from "react";

/**
 * Verlab's 3D brand button face, shared by every CTA: saturated blue that
 * lightens towards the bottom, sitting on a solid darker lip drawn inside the
 * box. Spread onto `style` and set the shape (radius, height, padding) with
 * classes. `lip` is the lip's depth in px. Same recipe as `.vs-btn` in
 * globals.css.
 */
export function button3d(lip = 3): CSSProperties {
  return {
    backgroundColor: "var(--vs-brand)",
    backgroundImage: "linear-gradient(180deg, rgba(92,134,255,0) 0%, rgba(92,134,255,0.6) 100%)",
    boxShadow: `inset 0 -${lip}px 0 var(--vs-brand-lip), inset 0 1px 0 rgba(255,255,255,0.28), 0 6px 4px -2px rgba(0,0,0,0.16), 0 18px 24px -12px rgba(26,75,255,0.5)`,
  };
}

/** The CTA's hover (light sweep + face wash, `.cta-shine`), settle on press. */
export const BUTTON_3D_MOTION =
  "cta-shine relative isolate overflow-hidden transition-transform duration-200 ease-out active:translate-y-0.5";
