"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { APP_URL } from "@/lib/constants";
import { isLight, onLight, sharpness } from "@/lib/client/power";
import { SiteTitle } from "./Reveal";

/** What each picture of field.jpg is about, in its order (7 across, 3 down). */
const NICHES = [
  "Pirates", "Symbols", "War animals", "Body facts", "Ancient Rome", "Jobs compared", "Anime stories",
  "Animals", "War stories", "Anime stories", "What if", "Jobs compared", "Air disasters", "Sea life",
  "Anime stories", "True stories", "Jobs compared", "War stories", "Strange history", "Superpowers", "Body facts",
];

// The ground is seen from above and turned, like the layers of the opened short.
const TURN = 0.56;
const TILT = 0.74;
const [COS, SIN, UP, FLAT] = [Math.cos(TURN), Math.sin(TURN), Math.cos(TILT), Math.sin(TILT)];
const TALL = 1.78; // a block is one wide and 9:16
const GAP = 0.17;

const VERTEX = `#version 300 es
in vec2 aEdge; in vec2 aOut; in vec2 aPart;
in vec4 aBlock; in float aLift;
uniform vec2 uView; uniform float uSize;
out vec2 vAt; out vec2 vOut; out float vDeep; out float vTop; flat out float vPicture; flat out float vLift;
void main() {
  float high = aLift - aPart.x * 3.4;
  vec2 ground = aBlock.xy + aEdge;
  vec2 turned = vec2(ground.x * ${COS.toFixed(5)} - ground.y * ${SIN.toFixed(5)}, ground.x * ${SIN.toFixed(5)} + ground.y * ${COS.toFixed(5)});
  vec2 at = vec2(turned.x, turned.y * ${FLAT.toFixed(5)} + high * ${UP.toFixed(5)}) * uSize;
  float far = turned.y * ${UP.toFixed(5)} - high * ${FLAT.toFixed(5)};
  gl_Position = vec4(at / uView * 2.0, far * 0.02, 1.0);
  vAt = aEdge; vOut = aOut; vDeep = aPart.x * 3.4; vTop = aPart.y; vPicture = aBlock.z; vLift = aLift;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt; in vec2 vOut; in float vDeep; in float vTop; flat in float vPicture; flat in float vLift;
uniform sampler2D uPictures;
out vec4 color;
float inside(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return -(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r); }
void main() {
  float woke = smoothstep(0.04, 0.8, vLift);
  if (vTop > 0.5) {
    vec2 uv = vec2(vAt.x + 0.5, 0.5 - vAt.y / ${TALL});
    uv = clamp(uv, 0.012, 0.988);
    vec2 cell = vec2(mod(vPicture, 7.0), floor(vPicture / 7.0));
    vec3 picture = texture(uPictures, (cell + uv) / vec2(7.0, 3.0)).rgb;
    float grey = dot(picture, vec3(0.3, 0.59, 0.11));
    vec3 asleep = mix(vec3(0.62, 0.76, 0.97), vec3(0.965, 0.98, 1.0), smoothstep(0.0, 0.85, grey));
    vec3 tone = mix(asleep, picture, woke);
    tone += woke * 0.16 * smoothstep(0.35, 1.0, uv.x * 0.5 + (1.0 - uv.y) * 0.7);
    float rim = inside(vAt, vec2(0.5, ${(TALL / 2).toFixed(3)}), 0.12);
    tone = mix(vec3(1.0), tone, smoothstep(0.022, 0.036, rim));
    color = vec4(tone, 1.0);
  } else {
    float light = 0.5 + 0.5 * dot(vOut, normalize(vec2(-0.9, -0.35)));
    vec3 blue = mix(vec3(0.03, 0.22, 0.66), vec3(0.2, 0.56, 1.0), light);
    vec3 pale = mix(vec3(0.72, 0.83, 0.97), vec3(0.86, 0.92, 1.0), light);
    vec3 side = mix(pale, blue, smoothstep(0.0, 0.5, vLift));
    side = mix(side, vec3(1.0), 0.45 * smoothstep(0.05, 0.0, vDeep));
    color = vec4(mix(side, vec3(1.0), smoothstep(0.15, 1.5 + vLift * 0.7, vDeep)), 1.0);
  }
}`;

function program(gl: WebGL2RenderingContext) {
  const made = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
}

/** One block with round corners: its top, then its sides. */
function block() {
  const ring: number[][] = [];
  const r = 0.12;
  for (const [x, y, from] of [[0.5 - r, TALL / 2 - r, 0], [r - 0.5, TALL / 2 - r, 1], [r - 0.5, r - TALL / 2, 2], [0.5 - r, r - TALL / 2, 3]]) {
    for (let i = 0; i <= 6; i++) {
      const angle = (from + i / 6) * (Math.PI / 2);
      ring.push([x + Math.cos(angle) * r, y + Math.sin(angle) * r, Math.cos(angle), Math.sin(angle)]);
    }
  }
  const points: number[] = [];
  const put = (p: number[], deep: number, top: number) => points.push(p[0], p[1], p[2], p[3], deep, top);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    put([0, 0, 0, 0], 0, 1);
    put(a, 0, 1);
    put(b, 0, 1);
    for (const [p, deep] of [[a, 0], [a, 1], [b, 0], [b, 0], [a, 1], [b, 1]] as [number[], number][]) put(p, deep, 0);
  });
  return new Float32Array(points);
}

/** A field of shorts as wide as the page. The ones under the pointer climb and
 * take their colours; with nobody there, something keeps passing under it. */
export function NicheField() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const host = section.current!;
    const tag = label.current!;
    const gl = el.getContext("webgl2", { antialias: true, alpha: true });
    const made = gl && program(gl);
    if (!gl || !made) {
      host.dataset.flat = "";
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    gl.useProgram(made);
    gl.enable(gl.DEPTH_TEST);
    const attribute = (name: string, size: number, stride: number, offset: number, each: number) => {
      const at = gl.getAttribLocation(made, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(at, each);
    };
    const shape = block();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
    attribute("aEdge", 2, 6, 0, 0);
    attribute("aOut", 2, 6, 2, 0);
    attribute("aPart", 2, 6, 4, 0);
    const places = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, places);
    attribute("aBlock", 4, 4, 0, 1);
    const lifts = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lifts);
    attribute("aLift", 1, 1, 0, 1);

    let ready = false;
    const picture = new window.Image();
    picture.onload = () => {
      if (gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      ready = true;
      el.dataset.ready = "";
      if (still) for (let i = 0; i < 200; i++) step(1 / 60, 0);
      draw();
    };

    let width = 0;
    let height = 0;
    let size = 100;
    let count = 0;
    let blocks = new Float32Array();
    let lift = new Float32Array();
    let speed = new Float32Array();

    const lay = () => {
      width = el.clientWidth;
      height = el.clientHeight;
      if (!width || !height) return;
      const density = sharpness(width < 640 ? 1.5 : 2);
      el.width = Math.round(width * density);
      el.height = Math.round(height * density);
      gl.viewport(0, 0, el.width, el.height);
      size = Math.max(74, Math.min(132, width * 0.078));
      const found: number[] = [];
      for (let row = -30; row <= 30; row++) {
        for (let column = -40; column <= 40; column++) {
          const x = column * (1 + GAP);
          const y = row * (TALL + GAP);
          const right = (x * COS - y * SIN) * size;
          const up = (x * SIN + y * COS) * FLAT * size;
          if (Math.abs(right) > width / 2 + size * 1.4 || up > height / 2 + size || up < -height / 2 - size * 3) continue;
          found.push(x, y, (((column * 5 + row * 8) % 21) + 21) % 21, 0);
        }
      }
      blocks = new Float32Array(found);
      count = found.length / 4;
      lift = new Float32Array(count);
      speed = new Float32Array(count);
      gl.bindBuffer(gl.ARRAY_BUFFER, places);
      gl.bufferData(gl.ARRAY_BUFFER, blocks, gl.STATIC_DRAW);
      gl.uniform2f(gl.getUniformLocation(made, "uView"), width, height);
      gl.uniform1f(gl.getUniformLocation(made, "uSize"), size);
      draw();
    };

    // Where the climb is, in pixels from the middle of the canvas, y upwards.
    const here = { x: 0, y: 0 };
    let goal: { x: number; y: number } | null = null;
    let leader = -1;
    let level = 0;

    const step = (time: number, clock: number) => {
      const wander = {
        x: Math.sin(clock * 0.37) * width * 0.34,
        y: level + Math.sin(clock * 0.61 + 1) * height * 0.1,
      };
      const to = goal ?? wander;
      const follow = 1 - Math.exp(-time * (goal ? 11 : 2.6));
      here.x += (to.x - here.x) * follow;
      here.y += (to.y - here.y) * follow;
      // From the screen back to the ground, at about the height the blocks reach.
      const right = here.x / size;
      const back = (here.y / size - 0.75 * UP) / FLAT;
      const x = right * COS + back * SIN;
      const y = -right * SIN + back * COS;
      let near = Infinity;
      let next = -1;
      for (let i = 0; i < count; i++) {
        const dx = blocks[i * 4] - x;
        const dy = blocks[i * 4 + 1] - y;
        const away = dx * dx + dy * dy * 0.5;
        if (away < near) {
          near = away;
          next = i;
        }
      }
      // The block that leads keeps the lead until another is clearly nearer.
      if (leader >= 0 && leader < count && next !== leader) {
        const dx = blocks[leader * 4] - x;
        const dy = blocks[leader * 4 + 1] - y;
        if (dx * dx + dy * dy * 0.5 < near + 0.14) next = leader;
      }
      leader = next;
      for (let i = 0; i < count; i++) {
        const dx = blocks[i * 4] - x;
        const dy = blocks[i * 4 + 1] - y;
        const swell = Math.exp(-(dx * dx + dy * dy * 0.6) / 2.6);
        const target = swell * 0.95 + (i === leader ? 0.75 : 0) + (still ? 0 : 0.035 * Math.sin(clock * 1.3 + blocks[i * 4] * 0.8 + blocks[i * 4 + 1] * 0.5));
        speed[i] += ((target - lift[i]) * 120 - speed[i] * 15) * time;
        lift[i] += speed[i] * time;
      }
    };

    let half = 0;
    const draw = () => {
      if (!ready || !count) return;
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, lifts);
      gl.bufferData(gl.ARRAY_BUFFER, lift, gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, shape.length / 6, count);
      if (leader < 0) return;
      const [x, y, about] = blocks.subarray(leader * 4);
      const top = y + TALL / 2;
      const left = width / 2 + (x * COS - top * SIN) * size;
      const down = height / 2 - ((x * SIN + top * COS) * FLAT + lift[leader] * UP) * size;
      const name = NICHES[about];
      if (tag.textContent !== name) {
        tag.textContent = name;
        half = tag.offsetWidth / 2 + 12;
      }
      tag.style.transform = `translate(${Math.max(half, Math.min(width - half, left)).toFixed(1)}px, ${(down - 18).toFixed(1)}px) translate(-50%, -100%)`;
    };

    let frame = 0;
    let last = 0;
    const run = (now: number) => {
      frame = requestAnimationFrame(run);
      // On a phone with no finger on it, half the frames are enough.
      if (((width < 640 && !goal) || isLight()) && now - last < 30) return;
      // Small even steps, so a slow frame cannot shake the springs loose.
      const box = el.getBoundingClientRect();
      // With no pointer the climb stays near the middle of the screen, so it crosses the field as the page scrolls.
      level = Math.max(-0.24, Math.min(0.16, (box.top + height / 2 - innerHeight * 0.58) / height)) * height;
      let time = Math.min(0.05, (now - last) / 1000);
      last = now;
      while (time > 0) {
        const part = Math.min(time, 1 / 90);
        step(part, now / 1000);
        time -= part;
      }
      draw();
    };

    const point = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal = { x: event.clientX - box.left - width / 2, y: height / 2 - (event.clientY - box.top) };
    };
    const leave = () => {
      goal = null;
    };

    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !picture.src) picture.src = "/images/stack/field.webp";
        cancelAnimationFrame(frame);
        if (entry.isIntersecting && !still) {
          last = performance.now();
          frame = requestAnimationFrame(run);
        }
      },
      { rootMargin: "200px" }
    );
    const sized = new ResizeObserver(lay);
    lay();
    sized.observe(el);
    const forget = onLight(lay);
    seen.observe(el);
    if (!still) {
      host.addEventListener("pointermove", point);
      host.addEventListener("pointerdown", point);
      host.addEventListener("pointerleave", leave);
      host.addEventListener("pointercancel", leave);
    }
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      forget();
      sized.disconnect();
      host.removeEventListener("pointermove", point);
      host.removeEventListener("pointerdown", point);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointercancel", leave);
      picture.onload = null;
    };
  }, []);

  return (
    <section ref={section} className="st-field relative overflow-hidden">
      <div className="pointer-events-none relative z-10 [&_a]:pointer-events-auto">
        <SiteTitle
          text="New videos are read every day, so you see a niche while it is still climbing."
          action={
            <Link href={`${APP_URL}/niches`} className="vs-btn h-12 px-7 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
              See what is rising
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        >
          Get in before the crowd
        </SiteTitle>
      </div>
      <div aria-hidden className="st-field-ground">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
        <div ref={label} className="st-field-label absolute left-0 top-0" />
      </div>
    </section>
  );
}
