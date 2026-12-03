/**
 * Concentric border radius.
 *
 * When a rounded element sits inside another rounded element, their corners
 * should share one centre so the gap reads the same along the sides and
 * around the corner. This is the single source of truth for that maths; the
 * `nest-*` / `rounded-nested-*` utilities in `src/app/globals.css` implement
 * the same formula in CSS for class-based markup (use those in JSX; use this
 * for radii computed in JS / inline styles).
 *
 *   gap = border + padding  (space between the outer's edge and the inner)
 *
 *   gap ≤ R/2        → R − gap                       (truly concentric)
 *   R/2 < gap < 2R   → ease from R/2 back to `own`   (corners drift apart)
 *   gap ≥ 2R         → own                           (no longer a pair)
 *
 * The result is never below R/2 while the corners still read as a pair, is
 * rounded to a whole pixel, and is never negative. Fully round elements
 * (pills, avatars) are already concentric by geometry and are returned as is.
 */

export const FULLY_ROUND = 9999;

export interface ConcentricRadiusInput {
  /** Outer element's border-radius, px. */
  outer: number;
  /** Outer element's border width, px (0 when it has none). */
  border?: number;
  /** Space between the outer's inner edge and the inner element, px. */
  padding?: number;
  /** The inner element's normal radius when it isn't nested, px. */
  own: number;
}

export function concentricRadius({ outer, border = 0, padding = 0, own }: ConcentricRadiusInput): number {
  if (own >= FULLY_ROUND) return own;
  if (!(outer > 0) || outer >= FULLY_ROUND) return Math.max(0, Math.round(own));

  const gap = Math.max(0, border + padding);
  const half = outer / 2;
  let radius: number;
  if (gap <= half) radius = outer - gap;
  else if (gap >= 2 * outer) radius = own;
  else radius = half + (own - half) * ((gap - half) / (2 * outer - half));

  return Math.max(0, Math.round(radius));
}

/**
 * CSS custom properties that give an inline-styled container the same nesting
 * context as the `nest-r-*` / `nest-b-*` / `nest-p-*` utilities, so children
 * using `rounded-nested-*` follow it. `padding` is in px here.
 *
 * Note: the utilities set these on the container's children, not on the
 * container itself; spread this onto a wrapper *inside* the container.
 */
export function nestVars({ outer, border = 0, padding = 0 }: Omit<ConcentricRadiusInput, "own">) {
  return {
    "--nest-r": String(outer),
    "--nest-b": String(border),
    "--nest-p": String(padding),
  } as Record<`--nest-${"r" | "b" | "p"}`, string>;
}
