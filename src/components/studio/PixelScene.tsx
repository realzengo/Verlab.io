"use client";

import { useEffect, useRef } from "react";
import { useIsDark } from "@/components/dashboard/ToolFilm";
import { sharpness } from "@/lib/client/power";
import { cn } from "@/lib/utils";

const STITCH = 6;
const FPS = 12;

const SPRITES = {
  heart: [".xx.xx.", "xxxxxxx", "xxxxxxx", ".xxxxx.", "..xxx..", "...x..."],
  play: ["xx.....", "xxxx...", "xxxxxx.", "xxxxxxx", "xxxxxx.", "xxxx...", "xx....."],
  star: ["..x..", "..x..", "xxxxx", "..x..", "..x.."],
  bubble: [".xxxxxxx.", "xxxxxxxxx", "xx.xx.xxx", "xxxxxxxxx", ".xxxxxxx.", "..xx.....", "..x......"],
} as const;

type Palette = { sky: [string, string]; bars: string[]; phone: string; screen: string; lit: string; float: string[]; gap: string };

const DARK: Palette = {
  sky: ["#02040d", "#071552"],
  bars: ["#0b1f8c", "#1436d6", "#1a4bff", "#5c86ff", "#b9caff"],
  phone: "#dfe7ff",
  screen: "#0a1c78",
  lit: "#ffffff",
  float: ["#1a4bff", "#5c86ff", "#ffffff"],
  gap: "rgba(0,0,8,0.5)",
};
const LIGHT: Palette = {
  sky: ["#ffffff", "#e6edff"],
  bars: ["#d3dfff", "#a9c0ff", "#6f95ff", "#2f62ff", "#1a4bff"],
  phone: "#1a4bff",
  screen: "#dbe5ff",
  lit: "#1a4bff",
  float: ["#1a4bff", "#6f95ff", "#a9c0ff"],
  gap: "rgba(255,255,255,0.55)",
};

/** Verlab's knitted scene: two phones on a hill of sound, likes and plays
 * floating up from them. Every pixel is a small V stitch. Drawn at 12
 * drawings a second, only while on screen. */
export function PixelScene({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const isDark = useIsDark();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || isDark === null) return;
    const palette = isDark ? DARK : LIGHT;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = sharpness(window.innerWidth < 640 ? 1.5 : 2);
    const small = document.createElement("canvas");
    const pen = small.getContext("2d")!;

    // One stitch: the gaps around a V, laid over every pixel.
    const tile = document.createElement("canvas");
    tile.width = tile.height = STITCH * dpr;
    const knit = tile.getContext("2d")!;
    knit.scale(dpr, dpr);
    knit.fillStyle = palette.gap;
    knit.beginPath();
    knit.moveTo(0, 0);
    knit.lineTo(STITCH / 2, STITCH * 0.5);
    knit.lineTo(STITCH, 0);
    knit.closePath();
    knit.fill();
    knit.fillRect(STITCH / 2 - 0.3, STITCH * 0.4, 0.6, STITCH * 0.6);
    knit.fillRect(0, 0, 0.5, STITCH);

    let cols = 0;
    let rows = 0;
    const size = () => {
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      cols = small.width = Math.max(1, Math.ceil(width / STITCH));
      rows = small.height = Math.max(1, Math.ceil(height / STITCH));
    };

    const sprite = (name: keyof typeof SPRITES, x: number, y: number, color: string) => {
      pen.fillStyle = color;
      SPRITES[name].forEach((line, dy) => {
        for (let dx = 0; dx < line.length; dx++) if (line[dx] === "x") pen.fillRect(Math.round(x) + dx, Math.round(y) + dy, 1, 1);
      });
    };

    const barHeight = (x: number, t: number) => {
      const side = Math.min(1, Math.abs(x / cols - 0.5) * 2.3);
      const wave = Math.sin(x * 0.32 + t * 1.1) + Math.sin(x * 0.13 - t * 0.7) + Math.sin(x * 0.71 + t * 1.9) * 0.5;
      return Math.max(1, Math.round(rows * (0.07 + side * side * 0.3) * (0.75 + wave * 0.16)));
    };

    const phone = (cx: number, t: number, icon: "play" | "heart") => {
      const w = 15;
      const h = 25;
      const x = Math.round(cx - w / 2);
      const y = Math.round(rows - barHeight(cx, 0) - h + 7 + Math.sin(t * 1.3 + cx) * 1.2);
      pen.fillStyle = palette.phone;
      pen.fillRect(x + 1, y, w - 2, h);
      pen.fillRect(x, y + 1, w, h - 2);
      pen.fillStyle = palette.screen;
      pen.fillRect(x + 1, y + 2, w - 2, h - 5);
      sprite(icon, x + 4, y + 7, palette.lit);
      pen.fillStyle = palette.bars[2];
      pen.fillRect(x + 2, y + h - 5, w - 4, 1);
      pen.fillStyle = palette.lit;
      pen.fillRect(x + 2, y + h - 5, Math.round(((t * 0.18) % 1) * (w - 4)), 1);
      return { x: x + w / 2, y };
    };

    const draw = (t: number) => {
      const sky = pen.createLinearGradient(0, 0, 0, rows);
      sky.addColorStop(0, palette.sky[0]);
      sky.addColorStop(1, palette.sky[1]);
      pen.fillStyle = sky;
      pen.fillRect(0, 0, cols, rows);

      for (let i = 0; i < 46; i++) {
        const x = (i * 73.7) % cols;
        const y = (i * 31.3) % (rows * 0.62);
        const glow = Math.sin(t * 1.6 + i * 2.1);
        if (Math.abs(x / cols - 0.5) < 0.2 || glow < 0.1) continue;
        pen.globalAlpha = Math.min(1, glow);
        if (i % 9 === 0) sprite("star", x, y, palette.float[2]);
        else {
          pen.fillStyle = palette.float[1];
          pen.fillRect(Math.floor(x), Math.floor(y), 1, 1);
        }
        pen.globalAlpha = 1;
      }

      const wide = cols > 95;
      const phones = [phone(cols * (wide ? 0.15 : 0.24), t, "play"), phone(cols * (wide ? 0.85 : 0.76), t + 2, "heart")];
      for (let i = 0; i < 12; i++) {
        const from = phones[i % 2];
        const life = (t * 0.11 + i / 12) % 1;
        const x = from.x + (i % 2 ? -1 : 1) * (Math.sin(life * 7 + i) * 4 + ((i * 5) % 17) - 8);
        const y = from.y - 3 - life * rows * 0.75;
        pen.globalAlpha = Math.min(1, life * 8) * Math.max(0, 1 - life * 1.15);
        sprite((["heart", "play", "bubble"] as const)[i % 3], x - 3, y, palette.float[i % 3]);
      }
      pen.globalAlpha = 1;

      for (let x = 0; x < cols; x++) {
        const h = barHeight(x - (x % 2), t);
        for (let y = 0; y < h; y++) {
          pen.fillStyle = palette.bars[Math.min(palette.bars.length - 1, Math.floor((y / Math.max(6, rows * 0.34)) * palette.bars.length) + (y === h - 1 ? 1 : 0))];
          pen.fillRect(x, rows - 1 - y, 1, 1);
        }
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, cols * STITCH * dpr, rows * STITCH * dpr);
      ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    let frame = 0;
    let last = -1;
    let visible = false;
    const loop = (now: number) => {
      frame = visible ? requestAnimationFrame(loop) : 0;
      const step = Math.floor((now / 1000) * FPS);
      if (step === last) return;
      last = step;
      draw(step / FPS);
    };
    size();
    draw(3);
    const resize = new ResizeObserver(() => {
      size();
      draw(Math.max(last, 36) / FPS);
    });
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !still;
      if (visible && !frame) frame = requestAnimationFrame(loop);
    });
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
    };
  }, [isDark]);

  return <canvas ref={ref} aria-hidden className={cn("absolute inset-0 h-full w-full", className)} />;
}
