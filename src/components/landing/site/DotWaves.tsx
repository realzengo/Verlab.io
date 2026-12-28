"use client";

import { useEffect, useRef } from "react";
import { onLight, sharpness } from "@/lib/client/power";

/** Blue lines of dots, bending like cloth. Moves only while it is on screen. */
export function DotWaves({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    const draw = (time: number) => {
      pen.clearRect(0, 0, width, height);
      const lines = 26;
      for (let l = 0; l < lines; l++) {
        const p = l / (lines - 1);
        pen.fillStyle = `rgba(${Math.round(30 + 70 * p)},${Math.round(110 + 70 * p)},255,${0.4 + 0.6 * (1 - Math.abs(p - 0.5) * 2)})`;
        pen.beginPath();
        for (let x = 0; x <= width; x += 7) {
          const u = x / width;
          const pinch = 0.18 + 0.82 * Math.pow(Math.abs(u - 0.5) * 2, 1.4);
          const y =
            height * 0.5 +
            Math.sin(u * 5.2 + time * 0.00016 + p * 1.5) * height * 0.3 +
            (p - 0.5) * height * 1.25 * pinch +
            Math.sin(u * 11 - time * 0.0001 + p * 4) * 12;
          pen.rect(x, y, 2, 2);
        }
        pen.fill();
      }
    };
    const fit = () => {
      const scale = sharpness(2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      draw(last);
    };
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      draw(now);
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    const forget = onLight(fit);
    return () => {
      cancelAnimationFrame(frame);
      forget();
      resize.disconnect();
      seen.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
}
