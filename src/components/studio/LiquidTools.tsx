"use client";

import { useEffect, useRef } from "react";
import { SHAPES, type PinShape } from "@/components/studio/PinWall";
import { isLight, onLight, restsNow } from "@/lib/client/power";
import { whenNear } from "@/lib/client/when-near";

// One solid of polished metal over blue silk. It turns once and melts from one
// tool's shape into the next. Every shape is a small distance map; the shader
// walks through the two that are in play, so the change is a real melt and not
// a cross-fade.

const TEXELS = 288; // across a map; fewer on a phone, where the solid is small
const SPAN = 76; // shape units across a map
const MELT = 1.25; // seconds from one shape to the next

const VERTEX = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 centre;   // the solid's middle, in pixels from the bottom left
uniform float unit;    // pixels per shape unit
uniform float time;
uniform float melt;    // 0 = shape a, 1 = shape b
uniform vec2 turn;     // around y, around x
uniform sampler2D a;
uniform sampler2D b;
out vec4 ink;

const float SPAN = ${SPAN.toFixed(1)};
const float DEPTH = 5.2;
const float EYE = 190.0;

mat2 spin(float r) { float c = cos(r), s = sin(r); return mat2(c, -s, s, c); }

float flat2(vec2 p) {
  vec2 uv = p / SPAN + 0.5;
  vec2 inside = clamp(uv, 0.01, 0.99);
  float out2 = length(uv - inside) * SPAN;
  float d = mix(texture(a, inside).r, texture(b, inside).r, melt);
  return d + out2;
}

float solid(vec3 p) {
  float loose = sin(melt * 3.14159);
  // Half way the metal is liquid: it swells and ripples before it sets again.
  p.xy += loose * 1.7 * vec2(sin(p.y * 0.16 + time * 2.3), cos(p.x * 0.15 - time * 2.0));
  float d = flat2(p.xy) - loose * 1.6;
  float slab = abs(p.z) - DEPTH - loose * 2.0;
  float k = 4.4;
  float h = max(k - abs(d - slab), 0.0) / k;
  return max(d, slab) + h * h * k * 0.25;
}

vec3 slope(vec3 p) {
  vec2 e = vec2(0.6, -0.6);
  return normalize(e.xyy * solid(p + e.xyy) + e.yyx * solid(p + e.yyx) + e.yxy * solid(p + e.yxy) + e.xxx * solid(p + e.xxx));
}

float band(float x, float at, float wide, float soft) {
  return smoothstep(at - wide - soft, at - wide, x) * (1.0 - smoothstep(at + wide, at + wide + soft, x));
}

// The room the metal reflects: a dark studio, soft boxes, blue walls.
vec3 room(vec3 d) {
  vec3 c = mix(vec3(0.004, 0.02, 0.13), vec3(0.02, 0.2, 0.95), smoothstep(-0.75, 0.85, d.y));
  c *= 1.0 - 0.72 * band(d.y, -0.06, 0.05, 0.2);
  c += vec3(1.0, 1.05, 1.15) * 1.5 * band(d.y + d.x * 0.25, 0.62, 0.13, 0.12);
  c += vec3(0.8, 0.92, 1.1) * 1.25 * band(d.x - d.y * 0.2, -0.7, 0.07, 0.12);
  c += vec3(0.08, 0.42, 1.0) * 1.3 * band(d.x + d.y * 0.3, 0.72, 0.12, 0.2);
  c += vec3(0.35, 0.62, 1.0) * 0.5 * band(d.y, -0.62, 0.08, 0.22);
  c += vec3(0.75, 0.85, 1.0) * 0.55 * smoothstep(0.55, 1.0, d.z);
  return c;
}

float fold(vec2 p) {
  float t = time * 0.16;
  p += 9.0 * vec2(sin(p.y * 0.031 + t * 1.3), cos(p.x * 0.026 - t));
  return 5.0 * sin(p.x * 0.043 + p.y * 0.062 + t * 2.0)
       + 3.0 * sin(p.x * 0.081 - p.y * 0.035 - t * 1.6 + 1.7)
       + 1.3 * sin(p.x * 0.05 + p.y * 0.15 + t * 2.4);
}

vec3 silk(vec2 p) {
  float h = fold(p);
  vec3 n = normalize(vec3(h - fold(p + vec2(0.8, 0.0)), h - fold(p + vec2(0.0, 0.8)), 1.35));
  vec3 light = normalize(vec3(-0.5, 0.72, 0.62));
  float lit = max(dot(n, light), 0.0);
  float sheen = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);
  vec3 c = mix(vec3(0.002, 0.014, 0.12), vec3(0.008, 0.12, 0.78), smoothstep(0.15, 0.95, lit));
  return c + vec3(0.07, 0.24, 1.0) * sheen * 0.5;
}

vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 p = (gl_FragCoord.xy - centre) / unit;
  mat2 ry = spin(turn.x), rx = spin(turn.y);

  vec3 c = silk(p);
  c += vec3(0.02, 0.2, 0.9) * 0.5 * exp(-dot(p, p) / 1500.0);
  float wide = max(abs(cos(turn.x)), 0.2);
  vec2 under = p - vec2(5.0, -9.0);
  c *= 1.0 - 0.72 * (1.0 - smoothstep(-5.0, 13.0, flat2(vec2(under.x / wide, under.y)) * wide));

  if (dot(p, p) < 44.0 * 44.0) {
    vec3 from = vec3(0.0, 0.0, EYE);
    vec3 dir = normalize(vec3(p, -EYE));
    from.yz = rx * from.yz; dir.yz = rx * dir.yz;
    from.xz = ry * from.xz; dir.xz = ry * dir.xz;
    float t = EYE - 46.0, d = 0.0, near = 1e3;
    bool found = false;
    for (int i = 0; i < 72; i++) {
      d = solid(from + dir * t);
      near = min(near, d);
      if (d < 0.03) { found = true; break; }
      t += d * 0.82;
      if (t > EYE + 46.0) break;
    }
    if (found || near < 1.0 / unit) {
      vec3 at = from + dir * t;
      if (!found) at = from + dir * min(t, EYE);
      vec3 n = slope(at);
      vec3 r = reflect(dir, n);
      // Back out of the solid's own turn, so the lights stay where they are.
      r.xz = r.xz * ry; r.yz = r.yz * rx;
      vec3 face = n; face.xz = face.xz * ry; face.yz = face.yz * rx;
      float rim = pow(1.0 - max(dot(n, -dir), 0.0), 4.0);
      vec3 metal = room(r) * mix(vec3(0.86, 0.92, 1.0), vec3(1.0), rim);
      metal += vec3(0.3, 0.58, 1.0) * rim * 0.5;
      metal *= 0.62 + 0.38 * smoothstep(-0.9, 0.5, face.y + face.z * 0.5);
      c = found ? metal : c;
    }
  }
  c = pow(film(c * 1.12), vec3(1.0 / 2.2));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  ink = vec4(c, 1.0);
}`;

/** Squared distance to the nearest zero, along one row (Felzenszwalb). `v`, `z` and `from` are scratch. */
function spread(f: Float64Array, n: number, at: number, stride: number, v: Int32Array, z: Float64Array, from: Float64Array) {
  for (let i = 0; i < n; i++) from[i] = f[at + i * stride];
  let k = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = 0;
    do {
      const r = v[k];
      s = (from[q] - from[r] + q * q - r * r) / (2 * (q - r));
    } while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    f[at + q * stride] = (q - v[k]) ** 2 + from[v[k]];
  }
}

/** How far every point is from the shape's edge, in shape units; inside is below 0. */
function distances(shape: PinShape, MAP: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = MAP;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(MAP / 2, MAP / 2);
  ctx.scale(MAP / SPAN, -MAP / SPAN); // the texture's first row is its bottom
  ctx.scale(1, -1);
  SHAPES[shape](ctx);
  const { data } = ctx.getImageData(0, 0, MAP, MAP);
  const FAR = 1e10;
  const outside = new Float64Array(MAP * MAP);
  const inside = new Float64Array(MAP * MAP);
  for (let i = 0; i < MAP * MAP; i++) {
    const row = MAP - 1 - Math.floor(i / MAP);
    const cover = data[(row * MAP + (i % MAP)) * 4 + 3] / 255;
    outside[i] = cover >= 1 ? 0 : cover <= 0 ? FAR : Math.max(0, 0.5 - cover) ** 2;
    inside[i] = cover <= 0 ? 0 : cover >= 1 ? FAR : Math.max(0, cover - 0.5) ** 2;
  }
  const v = new Int32Array(MAP);
  const z = new Float64Array(MAP + 1);
  const line = new Float64Array(MAP);
  for (const grid of [outside, inside]) {
    for (let x = 0; x < MAP; x++) spread(grid, MAP, x, MAP, v, z, line);
    for (let y = 0; y < MAP; y++) spread(grid, MAP, y * MAP, 1, v, z, line);
  }
  const raw = new Float32Array(MAP * MAP);
  for (let i = 0; i < raw.length; i++) raw[i] = ((Math.sqrt(outside[i]) - Math.sqrt(inside[i])) * SPAN) / MAP;
  // A light blur takes the pixel steps out of the edge before it is polished.
  // Across, then down: the same as weighing all nine neighbours, for a third of the work.
  const soft = new Float32Array(raw.length);
  for (let pass = 0; pass < 5; pass++) {
    for (let y = 0, i = 0; y < MAP; y++)
      for (let x = 0; x < MAP; x++, i++) soft[i] = (raw[x ? i - 1 : i] + 2 * raw[i] + raw[x < MAP - 1 ? i + 1 : i]) / 4;
    for (let y = 0, i = 0; y < MAP; y++)
      for (let x = 0; x < MAP; x++, i++) raw[i] = (soft[y ? i - MAP : i] + 2 * soft[i] + soft[y < MAP - 1 ? i + MAP : i]) / 4;
  }
  return raw;
}

interface LiquidToolsProps {
  shapes: readonly PinShape[];
  /** The shape to hold: its index in `shapes`. */
  active: number;
  /** The part of the panel the solid sits in, measured from its size. */
  stage: (width: number, height: number) => { x: number; y: number; room: number };
}

export function LiquidTools({ shapes, active, stage }: LiquidToolsProps) {
  const host = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(active);
  const redraw = useRef(() => {});
  useEffect(() => {
    wanted.current = active;
    redraw.current();
  }, [active]);
  const place = useRef(stage);
  const list = shapes.join();

  useEffect(() => {
    const canvas = host.current;
    if (!canvas) return;
    return whenNear(canvas, () => {
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
      if (!gl) return; // No WebGL: the panel stays plain blue.

      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn("LiquidTools:", gl.getProgramInfoLog(program), ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)));
        return;
      }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.bindAttribLocation(program, 0, "p");
      const corner = gl.getAttribLocation(program, "p");
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      const at = Object.fromEntries(["centre", "unit", "time", "melt", "turn", "a", "b"].map((name) => [name, gl.getUniformLocation(program, name)]));
      gl.uniform1i(at.a, 0);
      gl.uniform1i(at.b, 1);

      // Measuring a shape takes a while, so each one is made in a quiet moment,
      // the one to show first. A shape that is asked for early is made at once.
      const small = canvas.clientWidth < 640;
      const MAP = isLight() ? 144 : small ? 192 : TEXELS;
      const names = list.split(",") as PinShape[];
      const maps: (WebGLTexture | undefined)[] = names.map(() => undefined);
      const need = (i: number) => {
        if (maps[i]) return maps[i];
        const field = distances(names[i], MAP);
        const texture = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, MAP, MAP, 0, gl.RED, gl.FLOAT, field);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
        return (maps[i] = texture);
      };
      let quiet: ReturnType<typeof setTimeout>;
      let idle = 0;
      const makeNext = () => {
        const next = maps.findIndex((texture) => !texture);
        if (next < 0) return;
        const make = () => {
          need(next);
          quiet = setTimeout(makeNext, 160);
        };
        if (window.requestIdleCallback) idle = window.requestIdleCallback(make, { timeout: 2500 });
        else make();
      };
      need(wanted.current);
      quiet = setTimeout(makeNext, 300);

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let sharp = Math.min(window.devicePixelRatio, isLight() ? 0.75 : small ? 1.25 : 1.75);
      let from = wanted.current;
      let to = wanted.current;
      let melt = 1;
      let clock = 0;
      const hand = { x: 0, y: 0, toX: 0, toY: 0 };

      const draw = () => {
        const { clientWidth: w, clientHeight: h } = canvas;
        const { x, y, room } = place.current(w, h);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(at.centre, x * sharp, (h - y + Math.sin(clock * 0.9) * room * 0.012) * sharp);
        gl.uniform1f(at.unit, (room / 78) * sharp);
        gl.uniform1f(at.time, clock);
        const eased = melt < 0.5 ? 4 * melt ** 3 : 1 - (2 - 2 * melt) ** 3 / 2;
        gl.uniform1f(at.melt, eased);
        gl.uniform2f(at.turn, -0.42 + Math.sin(clock * 0.55) * 0.16 + hand.x * 0.38 + eased * Math.PI * 2, 0.2 + Math.cos(clock * 0.43) * 0.06 - hand.y * 0.24);
        const [first, second] = [need(from)!, need(to)!];
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, first);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, second);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const resize = () => {
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * sharp));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * sharp));
        draw();
      };
      const step = (dt: number) => {
        clock += dt;
        hand.x += (hand.toX - hand.x) * (1 - Math.exp(-dt * 5));
        hand.y += (hand.toY - hand.y) * (1 - Math.exp(-dt * 5));
        // Someone running down the list gets quicker melts, never a jump.
        if (melt < 1) melt = Math.min(1, melt + (dt / MELT) * (wanted.current === to ? 1 : 2.6));
        else if (wanted.current !== to) {
          from = to;
          to = wanted.current;
          melt = 0;
        }
      };

      const move = (event: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * 2 - 1;
        const y = 1 - ((event.clientY - box.top) / box.height) * 2;
        const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
        hand.toX = inside ? x : 0;
        hand.toY = inside ? y : 0;
      };

      let frame = 0;
      let before = 0;
      let slow = 0;
      const loop = (ms: number) => {
        frame = requestAnimationFrame(loop);
        if (restsNow(ms, before)) return;
        const took = ms - before;
        before = ms;
        // A slow graphics card gets fewer pixels rather than a slow picture.
        if (took > 24 && took < 200 && ++slow === 40 && sharp > 0.8 && !isLight()) {
          sharp = Math.max(0.75, sharp * 0.7);
          slow = 0;
          resize();
        }
        step(Math.min(took / 1000, 0.05));
        draw();
      };
      const forget = onLight(() => {
        sharp = Math.min(sharp, 0.75);
        resize();
      });
      const sizes = new ResizeObserver(resize);
      sizes.observe(canvas);
      const seen = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting && !still) {
          before = performance.now();
          frame = requestAnimationFrame(loop);
        }
      });
      seen.observe(canvas);
      if (still) {
        redraw.current = () => {
          from = to = wanted.current;
          draw();
        };
      } else {
        window.addEventListener("pointermove", move, { passive: true });
      }

      return () => {
        cancelAnimationFrame(frame);
        redraw.current = () => {};
        forget();
        window.removeEventListener("pointermove", move);
        sizes.disconnect();
        seen.disconnect();
        clearTimeout(quiet);
        if (idle) window.cancelIdleCallback(idle);
        maps.forEach((texture) => texture && gl.deleteTexture(texture));
        gl.deleteProgram(program);
      };
    });
  }, [list]);

  return <canvas ref={host} aria-hidden className="absolute inset-0 h-full w-full motion-safe:animate-[note-fade_700ms_ease-out]" />;
}
