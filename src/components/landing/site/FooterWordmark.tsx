"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { europaGrotesk } from "@/lib/fonts";
import { cn } from "@/lib/utils";

/** The name as wide as the page, always there and barely visible. A soft
 * light trails the pointer and brings out the part of the word under it. */
export function FooterWordmark() {
  const box = useRef<HTMLDivElement>(null);
  const light = useRef({ x: 0, y: 0, toX: 0, toY: 0, frame: 0 });

  useEffect(() => {
    const state = light.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);

  const place = () => {
    const state = light.current;
    box.current?.style.setProperty("--mx", `${state.x}px`);
    box.current?.style.setProperty("--my", `${state.y}px`);
  };

  const follow = () => {
    const state = light.current;
    state.x += (state.toX - state.x) * 0.11;
    state.y += (state.toY - state.y) * 0.11;
    place();
    const arrived = Math.hypot(state.toX - state.x, state.toY - state.y) < 0.4;
    state.frame = arrived ? 0 : requestAnimationFrame(follow);
  };

  const aim = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const state = light.current;
    state.toX = event.clientX - rect.left;
    state.toY = event.clientY - rect.top;
    // Coming in: the light starts under the pointer, it doesn't fly over.
    if (!el.hasAttribute("data-lit")) {
      state.x = state.toX;
      state.y = state.toY;
      place();
      el.setAttribute("data-lit", "");
    }
    if (!state.frame) state.frame = requestAnimationFrame(follow);
  };

  return (
    <div
      ref={box}
      aria-hidden
      onPointerMove={aim}
      onPointerLeave={() => box.current?.removeAttribute("data-lit")}
      className={cn("st-wordmark relative mt-8 h-[27vw] select-none overflow-hidden text-center sm:mt-10", europaGrotesk.className)}
    >
      <span className="st-word st-word-rest">Verlab</span>
      <span className="st-word st-word-glow">Verlab</span>
      <span className="st-word st-word-edge">Verlab</span>
    </div>
  );
}
