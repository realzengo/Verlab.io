"use client";

import { useEffect, useRef } from "react";
import { onLight, restsNow, sharpness } from "@/lib/client/power";
import { whenNear } from "@/lib/client/when-near";
import { cn } from "@/lib/utils";

// The retro corridor: a grid box flown through at speed, stars behind its
// walls and lights that race down its lines. One quad, one shader, no library.

const VERTEX = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time; uniform vec2 look;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }

float stars(vec2 uv) {
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    float depth = fract(float(i) * 0.25 + time * 0.035);
    vec2 q = uv * mix(26.0, 3.0, depth) + float(i) * 37.0;
    vec2 cell = floor(q), at = fract(q) - 0.5;
    float r = hash(cell);
    vec2 off = (vec2(r, fract(r * 57.0)) - 0.5) * 0.7;
    float px = fwidth(q.x);
    float dot_ = smoothstep(px * mix(1.1, 2.4, depth), 0.0, length(at - off));
    sum += dot_ * step(0.72, fract(r * 91.0)) * sin(depth * 3.1416) * (0.4 + 0.6 * fract(r * 13.0));
  }
  return sum;
}

float grid(float x, float width) {
  float px = fwidth(x);
  float d = abs(fract(x - 0.5) - 0.5);
  float w = max(width, px * 0.7);
  return smoothstep(w + px, w - px * 0.2, d) * min(1.0, width / (px * 0.7) + 0.25) * smoothstep(0.7, 0.25, px);
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - size) / size.y;
  float wide = max(size.x / size.y, 0.7);
  vec2 box = vec2(wide * 1.02, 1.05);
  vec3 ray = vec3(uv - look * 0.12, 1.0);
  vec2 hits = box / max(abs(ray.xy), 1e-4);
  bool side = hits.x < hits.y;
  float t = min(hits.x, hits.y);
  vec3 p = ray * t;
  float along = p.z * 3.2 + time * 0.9;
  float across = (side ? p.y : p.x) * 3.2;

  // Darker behind the words, so they stay the sharpest thing here.
  float calm = smoothstep(0.18, 0.95, length(uv / vec2(1.45, 1.0)));
  float far = exp(-(p.z - 1.0) * 0.42) * mix(0.32, 1.0, calm);
  float lines = max(grid(across, 0.011), grid(along, 0.011));

  // Lights on the lines that run away from us: a hot head, a long tail.
  float lane = floor(across + 0.5) + (side ? sign(ray.x) * 40.0 : sign(ray.y) * 90.0);
  float seed = hash(vec2(lane, 3.7));
  float run = fract((p.z * 3.2 + time * (3.0 + seed * 5.0)) / 26.0 + seed * 7.0);
  float comet = pow(run, 9.0) * step(0.42, fract(seed * 17.0));
  float onLane = grid(across, 0.017);

  // A few tiles light up, one after another.
  vec2 tile = vec2(floor(along + 0.5), lane);
  float blink = hash(tile);
  float lit = step(0.955, blink) * (0.5 + 0.5 * sin(time * (0.6 + blink) + blink * 40.0));
  vec2 inTile = abs(vec2(fract(along + 0.5), fract(across + 0.5)) - 0.5);
  float fill = lit * step(max(inTile.x, inTile.y), 0.44);

  vec3 night = mix(vec3(0.008, 0.012, 0.045), vec3(0.02, 0.075, 0.52), smoothstep(0.25, 1.0, length(uv / vec2(wide, 1.0)) * 0.78));
  vec3 c = night + stars(uv - look * 0.06) * vec3(0.85, 0.92, 1.0) * 1.35;
  c += vec3(0.05, 0.17, 0.95) * fill * far * 0.75;
  c += mix(vec3(0.10, 0.28, 1.0), vec3(0.62, 0.76, 1.0), far) * lines * far * 0.62;
  c += mix(vec3(0.2, 0.42, 1.0), vec3(1.0), pow(run, 40.0)) * comet * onLane * (0.12 + far) * 1.9;
  color = vec4(pow(c, vec3(0.82)), 1.0);
}`;

export function StarTunnel({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    return whenNear(canvas, () => {
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
      if (!gl) return;

      const program = gl.createProgram()!;
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const slot = gl.getAttribLocation(program, "a");
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
      const size = gl.getUniformLocation(program, "size");
      const time = gl.getUniformLocation(program, "time");
      const look = gl.getUniformLocation(program, "look");

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const eye = { x: 0, y: 0, toX: 0, toY: 0 };
      const draw = (seconds: number) => {
        gl.uniform2f(size, canvas.width, canvas.height);
        gl.uniform1f(time, seconds);
        gl.uniform2f(look, eye.x, eye.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const resize = () => {
        const ratio = sharpness(canvas.clientWidth < 640 ? 1.25 : 1.75);
        canvas.width = Math.round(canvas.clientWidth * ratio);
        canvas.height = Math.round(canvas.clientHeight * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        if (still) draw(8);
      };
      const watcher = new ResizeObserver(resize);
      watcher.observe(canvas);
      const seen = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting && !still) frame = requestAnimationFrame(loop);
      });
      const move = (event: PointerEvent) => {
        eye.toX = (event.clientX / window.innerWidth) * 2 - 1;
        eye.toY = 1 - (event.clientY / window.innerHeight) * 2;
      };

      let frame = 0;
      let last = 0;
      const loop = (ms: number) => {
        frame = requestAnimationFrame(loop);
        if (restsNow(ms, last)) return;
        last = ms;
        eye.x += (eye.toX - eye.x) * 0.05;
        eye.y += (eye.toY - eye.y) * 0.05;
        draw(8 + ms / 1000);
      };
      seen.observe(canvas);
      const forget = onLight(resize);
      if (!still) {
        window.addEventListener("pointermove", move, { passive: true });
      }
      return () => {
        cancelAnimationFrame(frame);
        forget();
        watcher.disconnect();
        seen.disconnect();
        window.removeEventListener("pointermove", move);
        gl.deleteProgram(program);
      };
    });
  }, []);

  return <canvas ref={ref} aria-hidden className={cn("absolute inset-0 h-full w-full", className)} />;
}
