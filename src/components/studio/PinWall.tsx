"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// A wall of blue pins, like the desk toy: something behind it pushes the pins
// out into a shape, and the pointer presses them like a hand. Pins are one
// instanced mesh; their heights live in a small texture that the shader also
// reads to cast shadows between them.

const RISE = 7.5;
const HOLD = 5.2;
const DISTANCE = 200;

type Ctx = CanvasRenderingContext2D;
type Box = [x: number, y: number, w: number, h: number, r: number];
const boxes = (ctx: Ctx, list: Box[], rule?: CanvasFillRule) => {
  ctx.beginPath();
  for (const [x, y, w, h, r] of list) ctx.roundRect(x, y, w, h, r);
  ctx.fill(rule);
};
const path = (ctx: Ctx, points: number[][]) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y));
  ctx.closePath();
  ctx.fill();
};
const line = (ctx: Ctx, points: number[][], width: number) => {
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y));
  ctx.stroke();
};
const ring = (ctx: Ctx, x: number, y: number, r: number, width: number) => {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
};

// Drawn around 0,0 in pin units, about 56 across, with y going down.
export const SHAPES = {
  mark: (ctx: Ctx) =>
    path(ctx, [[88, 97], [187, 97], [207, 202], [158, 220], [207, 238], [227, 290], [245, 238], [294, 219], [245, 202], [261, 97], [360, 97], [382, 134], [247, 371], [202, 371], [67, 134]].map(([x, y]) => [(x - 224.5) / 5.62, (y - 234) / 5.62])),
  voice: (ctx: Ctx) => boxes(ctx, [10, 22, 36, 18, 48, 30, 42, 16, 26, 12].map((h, i) => [i * 5.9 - 28.5, -h / 2, 3.6, h, 1.8] as Box)),
  video: (ctx: Ctx) => {
    boxes(ctx, [[-16, -28, 32, 56, 7], [-12.5, -24.5, 25, 49, 4]], "evenodd");
    path(ctx, [[-6, -9], [10, 0], [-6, 9]]);
  },
  image: (ctx: Ctx) => {
    boxes(ctx, [[-28, -22, 56, 44, 7], [-24.4, -18.4, 48.8, 36.8, 4]], "evenodd");
    path(ctx, [[-21, 15], [-7, -4], [2, 7], [9, -1], [21, 15]]);
    ctx.beginPath();
    ctx.arc(12, -10, 4.6, 0, Math.PI * 2);
    ctx.fill();
  },
  clips: (ctx: Ctx) => {
    ring(ctx, -17, -14, 7.5, 4);
    ring(ctx, -17, 14, 7.5, 4);
    line(ctx, [[-11, -9.5], [26, 17]], 4.4);
    line(ctx, [[-11, 9.5], [26, -17]], 4.4);
  },
  bend: (ctx: Ctx) => {
    line(ctx, [[-26, -13], [12, -13]], 5);
    path(ctx, [[10, -23], [27, -13], [10, -3]]);
    line(ctx, [[26, 13], [-12, 13]], 5);
    path(ctx, [[-10, 3], [-27, 13], [-10, 23]]);
  },
  niches: (ctx: Ctx) => {
    ring(ctx, -5, -5, 19, 4.4);
    line(ctx, [[10.5, 10.5], [24, 24]], 6.4);
    boxes(ctx, [[-15, -2, 4, 8, 1.6], [-7.5, -8, 4, 14, 1.6], [0, -15, 4, 21, 1.6]]);
  },
  script: (ctx: Ctx) => {
    ctx.save();
    ctx.rotate(Math.PI / 4);
    boxes(ctx, [[-6, -31, 12, 7, 2.4], [-6, -21.5, 12, 34, 0.5]]);
    path(ctx, [[-6, 15], [6, 15], [0, 29]]);
    ctx.restore();
    line(ctx, [[6, 24], [26, 24]], 4);
  },
  words: (ctx: Ctx) => {
    boxes(ctx, [[-28, -21, 56, 42, 8], [-20, -10.5, 24, 4.4, 2.2], [9, -10.5, 11, 4.4, 2.2], [-20, -2.2, 12, 4.4, 2.2], [-3, -2.2, 23, 4.4, 2.2], [-20, 6.1, 30, 4.4, 2.2]], "evenodd");
  },
};
export type PinShape = keyof typeof SHAPES;

function heights(shape: PinShape, cols: number, rows: number, at: [number, number], scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(cols / 2 + at[0], rows / 2 - at[1]);
  ctx.scale(scale, scale);
  SHAPES[shape](ctx);
  const { data } = ctx.getImageData(0, 0, cols, rows);
  return Float32Array.from({ length: cols * rows }, (_, i) => data[((rows - 1 - Math.floor(i / cols)) * cols + (i % cols)) * 4 + 3] / 255);
}

const VERTEX = /* glsl */ `
  attribute vec2 cell;
  uniform sampler2D map;
  uniform vec2 grid;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  void main() {
    vHeight = texture2D(map, (cell + 0.5) / grid).r;
    float stagger = mod(cell.y, 2.0) * 0.5 - 0.25;
    vec3 p = position;
    p.xy += cell - grid * 0.5 + vec2(stagger, 0.0);
    p.z = position.z < -0.5 ? -3.0 : position.z + vHeight;
    vWorld = p;
    vNormal = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform vec2 grid;
  uniform float rise;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  float at(vec2 p) { return texture2D(map, (p + grid * 0.5 + 0.5) / grid).r; }
  void main() {
    vec3 n = normalize(vNormal);
    vec3 light = normalize(vec3(-0.62, 0.66, 0.62));
    vec3 view = normalize(cameraPosition - vWorld);

    // Walk toward the light: any pin taller than the ray puts this one in shade.
    float shade = 0.0;
    for (int i = 1; i <= 14; i++) {
      float t = float(i) * 0.75;
      vec3 q = vWorld + light * (t + 0.5);
      shade = max(shade, clamp((at(q.xy) - q.z) * 0.9, 0.0, 1.0) * (1.0 - t / 14.0));
    }
    // How deep between its neighbours this point sits.
    float around = 0.25 * (at(vWorld.xy + vec2(1.4, 0.0)) + at(vWorld.xy - vec2(1.4, 0.0)) + at(vWorld.xy + vec2(0.0, 1.4)) + at(vWorld.xy - vec2(0.0, 1.4)));
    float open = exp(-max(max(around, vHeight) - vWorld.z, 0.0) * 0.62);

    float up = clamp(vHeight / rise, 0.0, 1.0);
    vec3 base = mix(vec3(0.006, 0.07, 0.85), vec3(0.02, 0.17, 1.0), smoothstep(0.0, 0.35, up));
    base = mix(base, vec3(0.92, 0.95, 1.0), smoothstep(0.45, 0.95, up));

    float lit = max(dot(n, light), 0.0) * (1.0 - shade * 0.86);
    float spec = pow(max(dot(n, normalize(light + view)), 0.0), 46.0) * (1.0 - shade);
    vec3 color = base * (0.3 + 1.25 * lit) * mix(0.2, 1.0, open);
    color += vec3(0.05, 0.16, 0.7) * pow(1.0 - max(dot(n, view), 0.0), 3.0) * open * 0.6;
    color += vec3(0.75, 0.85, 1.0) * spec * 0.45;
    gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)), 1.0);
  }
`;

interface PinWallProps {
  /** The shapes it moves through by itself. */
  shapes: readonly PinShape[];
  /** Holds one shape instead: its index in `shapes`. */
  active?: number;
  cols: number;
  rows: number;
  /** How many pins tall the view is; less when the wall is too narrow for it. */
  view: number;
  /** Where the shape's middle sits, in pins from the wall's middle. */
  at: [x: number, y: number];
  scale?: number;
  /** Columns kept out of view, so a turned wall never shows its end. */
  spare?: number;
  className?: string;
}

export function PinWall({ shapes: names, active, cols: COLS, rows: ROWS, view, at: [atX, atY], scale = 1, spare = 20, className }: PinWallProps) {
  const host = useRef<HTMLDivElement>(null);
  const held = useRef(active);
  useEffect(() => {
    held.current = active;
    host.current?.dispatchEvent(new Event("pinwall"));
  }, [active]);
  const list = names.join();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = () => {};
    let gone = false;

    (async () => {
      const THREE = await import("three");
      if (gone) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      } catch {
        return; // No WebGL: the panel stays plain blue.
      }
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shader encodes its own output
      renderer.setClearColor(0x02104a);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.domElement.className = "absolute inset-0 h-full w-full motion-safe:animate-[note-fade_700ms_ease-out]";
      el.append(renderer.domElement);

      const count = COLS * ROWS;
      const now = new Float32Array(count);
      const map = new THREE.DataTexture(now, COLS, ROWS, THREE.RedFormat, THREE.FloatType);

      // A shaft with a domed head, standing on z.
      const profile = [[0.44, -1], [0.44, -0.06], [0.4, 0.08], [0.26, 0.2], [0, 0.25]].map(([r, z]) => new THREE.Vector2(r, z));
      const pin = new THREE.LatheGeometry(profile, 9).rotateX(Math.PI / 2);
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.index = pin.index;
      geometry.setAttribute("position", pin.getAttribute("position"));
      geometry.setAttribute("normal", pin.getAttribute("normal"));
      const cells = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) cells.set([i % COLS, Math.floor(i / COLS)], i * 2);
      geometry.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 2));
      geometry.instanceCount = count;
      const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms: { map: { value: map }, grid: { value: new THREE.Vector2(COLS, ROWS) }, rise: { value: RISE } } });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      const scene = new THREE.Scene();
      scene.add(mesh);
      const camera = new THREE.PerspectiveCamera(26, 1, 10, 500);

      const shapes = (list.split(",") as PinShape[]).map((name) => heights(name, COLS, ROWS, [atX, atY], scale));
      let shown = held.current ?? 0;
      let previous = -1;
      let since = 0;
      let visible = true;
      const hand = { x: 0, y: 0, press: 0, target: 0, tiltX: 0, tiltY: 0 };
      const ray = new THREE.Raycaster();
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2);
      const hit = new THREE.Vector3();

      const step = (time: number, dt: number) => {
        const wanted = held.current ?? Math.floor(time / HOLD) % shapes.length;
        if (wanted !== shown) {
          previous = shown;
          shown = wanted;
          since = time;
        }
        const into = time - since;
        const next = shapes[shown];
        const last = previous < 0 ? null : shapes[previous];
        const ease = still ? 1 : 1 - Math.exp(-dt * 7);
        hand.press += (hand.target - hand.press) * (1 - Math.exp(-dt * 6));
        for (let i = 0; i < count; i++) {
          const x = i % COLS;
          const y = Math.floor(i / COLS);
          // The change sweeps across the wall from the top left.
          const arrived = still || into > (x + (ROWS - y)) * 0.8 / (COLS + ROWS);
          const shape = arrived ? next[i] : last ? last[i] : 0;
          const swell = 0.75 + 0.45 * Math.sin(x * 0.13 + time * 0.8) * Math.cos(y * 0.11 - time * 0.55) + 0.25 * Math.sin((x + y) * 0.21 - time * 1.1);
          let target = shape * RISE + swell * (1 - shape);
          if (hand.press > 0.01) {
            const dx = x - hand.x;
            const dy = y - hand.y;
            const near = Math.exp(-(dx * dx + dy * dy) / 52) * hand.press;
            target += shape > 0.5 ? -near * 4.6 : near * 4.2;
          }
          now[i] += (target - now[i]) * ease;
        }
        map.needsUpdate = true;
        camera.position.set(-34 + hand.tiltX * 10, -58 + hand.tiltY * 8, 188);
        camera.lookAt(0, -1, 0);
        renderer.render(scene, camera);
      };

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = el;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Always inside the wall, whatever the panel's shape.
        const tall = Math.min(view, (COLS - spare) / camera.aspect);
        camera.fov = (2 * Math.atan(tall / 2 / DISTANCE) * 180) / Math.PI;
        camera.updateProjectionMatrix();
        if (still) step(0, 1);
      };
      const watcher = new ResizeObserver(resize);
      watcher.observe(el);
      const seen = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      seen.observe(el);

      const move = (event: PointerEvent) => {
        const box = el.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * 2 - 1;
        const y = 1 - ((event.clientY - box.top) / box.height) * 2;
        const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
        hand.target = inside ? 1 : 0;
        if (!inside) return;
        ray.setFromCamera(new THREE.Vector2(x, y), camera);
        if (ray.ray.intersectPlane(plane, hit)) {
          hand.x = hit.x + COLS / 2;
          hand.y = hit.y + ROWS / 2;
        }
        hand.tiltX += (x - hand.tiltX) * 0.06;
        hand.tiltY += (y - hand.tiltY) * 0.06;
      };

      let frame = 0;
      let clock = 0;
      let before = 0;
      let slow = 0;
      const loop = (ms: number) => {
        frame = requestAnimationFrame(loop);
        if (!visible) return;
        // A slow graphics card gets fewer pixels rather than a slow wall.
        const took = ms - before;
        if (took > 24 && took < 120 && ++slow === 45) {
          renderer.setPixelRatio(1);
          resize();
        }
        const dt = Math.min(took / 1000, 0.05);
        before = ms;
        clock += dt;
        step(clock, dt);
      };
      if (still) {
        const redraw = () => step(0, 1);
        el.addEventListener("pinwall", redraw);
      } else {
        window.addEventListener("pointermove", move, { passive: true });
        frame = requestAnimationFrame(loop);
      }

      stop = () => {
        cancelAnimationFrame(frame);
        watcher.disconnect();
        seen.disconnect();
        window.removeEventListener("pointermove", move);
        geometry.dispose();
        pin.dispose();
        material.dispose();
        map.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      gone = true;
      stop();
    };
  }, [list, COLS, ROWS, view, atX, atY, scale, spare]);

  return <div ref={host} aria-hidden className={cn("absolute inset-0", className)} />;
}
