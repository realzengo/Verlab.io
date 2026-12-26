"use client";

import { useCallback, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";

export interface ComposerSize {
  width: number;
  height: number;
}

const KEY = "verlab-image-composer";
const DEFAULT: ComposerSize = { width: 920, height: 52 };
const MIN: ComposerSize = { width: 720, height: 52 };

let current: ComposerSize | null = null;
const listeners = new Set<() => void>();

function read(): ComposerSize {
  if (current) return current;
  current = DEFAULT;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as ComposerSize | null;
    if (saved && Number.isFinite(saved.width) && Number.isFinite(saved.height)) current = clamp(saved);
  } catch {
    // Private mode or an old value: the default size.
  }
  return current;
}

function clamp(size: ComposerSize): ComposerSize {
  return {
    width: Math.round(Math.min(Math.max(size.width, MIN.width), Math.max(MIN.width, window.innerWidth - 40))),
    height: Math.round(Math.min(Math.max(size.height, MIN.height), Math.max(MIN.height, window.innerHeight * 0.55))),
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The prompt box's size, remembered between visits. */
export function useComposerSize(): [ComposerSize, (size: ComposerSize) => void] {
  const size = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const set = useCallback((next: ComposerSize) => {
    current = clamp(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      // Not remembered, still resized.
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [size, set];
}

/** The corner arc: drag it to make the prompt box larger or smaller, double-click to switch between the two. */
export function ComposerResizeHandle({ size, onResize }: { size: ComposerSize; onResize: (size: ComposerSize) => void }) {
  function start(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const from = { x: event.clientX, y: event.clientY, ...size };
    handle.setPointerCapture(event.pointerId);
    // The box is centred, so its width grows by twice the distance dragged.
    const move = (e: globalThis.PointerEvent) => onResize({ width: from.width + (e.clientX - from.x) * 2, height: from.height + from.y - e.clientY });
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  function nudge(event: KeyboardEvent) {
    const step = { ArrowUp: [0, 24], ArrowDown: [0, -24], ArrowRight: [48, 0], ArrowLeft: [-48, 0] }[event.key];
    if (!step) return;
    event.preventDefault();
    onResize({ width: size.width + step[0], height: size.height + step[1] });
  }

  return (
    <button
      type="button"
      aria-label="Resize the prompt box"
      title="Drag to resize"
      onPointerDown={start}
      onKeyDown={nudge}
      onDoubleClick={() => onResize(size.height > 100 ? DEFAULT : { width: 1080, height: 220 })}
      className="group/resize absolute right-0 top-0 z-10 h-7 w-7 cursor-nesw-resize touch-none outline-none"
    >
      {/* Runs along the box's own corner, halfway between its edge and the Generate button. */}
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="absolute right-[5px] top-[5px] h-5 w-5 text-heading/20 transition-[color,transform] duration-200 ease-out group-hover/resize:-translate-y-px group-hover/resize:translate-x-px group-hover/resize:text-heading/60 group-focus-visible/resize:text-primary group-active/resize:text-heading/80">
        <path d="M1 1H2A17 17 0 0 1 19 18V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
