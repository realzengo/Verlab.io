"use client";

import { useEffect, useRef } from "react";
import { onLight, sharpness } from "@/lib/client/power";
import { cn } from "@/lib/utils";

// The moving landscape behind a video model's name. Every model has a place of
// its own, painted live by a small fragment shader: no picture is downloaded.

const VERT = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";

// `u` runs 0..1 upwards and 0..aspect to the right, `t` is seconds.
const LIB = `precision highp float;
uniform vec2 R; uniform float T;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5; mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = m * p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
float ridge(float x, float s) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * (1.0 - abs(2.0 * noise(vec2(x, s)) - 1.0)); x = x * 2.1 + 5.3; s += 3.1; a *= 0.47; }
  return v;
}
float stars(vec2 p, float t) {
  float s = 0.0;
  for (int k = 0; k < 2; k++) {
    float z = k == 0 ? 26.0 : 48.0; vec2 q = p * z, i = floor(q); float r = h2(i + float(k) * 17.0);
    vec2 c = vec2(h2(i + 3.0), h2(i + 9.0)) * 0.7 + 0.15;
    s += step(0.86, r) * smoothstep(0.13, 0.0, length(fract(q) - c)) * (0.45 + 0.55 * sin(t * (1.0 + r * 2.0) + r * 90.0)) * (r - 0.6) * 2.4;
  }
  return max(s, 0.0);
}
`;

const MAIN = `
void main() {
  vec2 u = gl_FragCoord.xy / R.y; float A = R.x / R.y;
  vec3 c = scene(u, A, T);
  c = c * (1.0 + c * 0.12) / (1.0 + c * 0.22);
  c += (h2(gl_FragCoord.xy + fract(T)) - 0.5) * 0.014;
  gl_FragColor = vec4(c, 1.0);
}`;

const SCENES = {
  // Mist between mountain ranges, the sun coming up.
  sunrise: `
vec3 scene(vec2 u, float A, float t) {
  vec2 s = vec2(A * 0.7, 0.66); float d = length(u - s);
  vec3 c = mix(vec3(1.0, 0.66, 0.38), vec3(0.24, 0.42, 0.72), smoothstep(0.42, 1.1, u.y + d * 0.12));
  c += vec3(1.0, 0.62, 0.28) * exp(-d * 3.2) * 0.75;
  float cl = smoothstep(0.48, 0.78, fbm(vec2(u.x * 1.5 - t * 0.02, u.y * 5.0)));
  c = mix(c, vec3(1.0, 0.8, 0.66), cl * 0.55 * smoothstep(0.5, 0.8, u.y));
  c = mix(c, vec3(1.5, 1.36, 1.05), smoothstep(0.09, 0.078, d));
  for (int i = 0; i < 5; i++) {
    float f = float(i), z = f / 4.0;
    float y = 0.62 - z * 0.42 + (ridge(u.x * (0.75 + z * 0.7) + f * 7.3 + t * 0.006 * (1.0 + f), f * 4.0) - 0.62) * (0.34 - z * 0.06);
    float m = smoothstep(0.006, -0.006, u.y - y);
    vec3 far = vec3(0.86, 0.56, 0.48), near = vec3(0.05, 0.12, 0.16);
    vec3 g = mix(far, near, pow(z, 0.75));
    g += vec3(1.0, 0.6, 0.3) * exp(-abs(u.x - s.x) * 1.6) * (1.0 - z) * 0.22;
    float mist = smoothstep(0.02, 0.26, y - u.y) * fbm(vec2(u.x * 2.2 - t * 0.05 + f, u.y * 5.0));
    c = mix(c, mix(g, vec3(1.0, 0.76, 0.6), mist * (1.0 - z) * 0.95), m);
  }
  for (int i = 0; i < 5; i++) {
    float f = float(i); vec2 b = vec2(mod(A * 0.25 + t * 0.05 + f * 0.07 + h1(f) * 0.05, A + 0.4) - 0.2, 0.8 + h1(f + 4.0) * 0.09 + sin(t * 0.6 + f) * 0.008);
    vec2 q = u - b; float w = 0.02; float wing = 0.012 * sin(abs(q.x) / w * 2.4) * (0.55 + 0.45 * sin(t * 5.0 + f * 2.0));
    c = mix(c, vec3(0.16, 0.13, 0.2), smoothstep(0.0052, 0.0015, abs(q.y - wing) + abs(q.x) * 0.1) * step(abs(q.x), w) * 0.85);
  }
  return c;
}`,
  // The sun going down over open water.
  ocean: `
float wave(vec2 p, float t) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * (1.0 - abs(sin(p.x + noise(p * 0.7 + t * 0.4) * 3.0 + t))); p = mat2(1.5, 1.1, -1.1, 1.5) * p; a *= 0.48; t *= 1.15; }
  return v;
}
vec3 sky(vec2 u, vec2 s, float t) {
  float d = length((u - s) * vec2(0.75, 1.0)), y = u.y - s.y + 0.06;
  vec3 c = mix(vec3(1.0, 0.5, 0.2), vec3(0.82, 0.26, 0.36), smoothstep(0.0, 0.24, y));
  c = mix(c, vec3(0.2, 0.14, 0.4), smoothstep(0.16, 0.62, y));
  c += vec3(1.0, 0.5, 0.16) * exp(-d * 4.5);
  float cl = fbm(vec2(u.x * 1.3 + t * 0.012, y * 7.5));
  c = mix(c, vec3(0.34, 0.12, 0.3), smoothstep(0.52, 0.74, cl) * 0.75 * smoothstep(0.03, 0.2, y));
  c += vec3(1.0, 0.44, 0.2) * smoothstep(0.42, 0.52, cl) * smoothstep(0.62, 0.52, cl) * 0.35 * exp(-d * 1.2);
  return c;
}
vec3 scene(vec2 u, float A, float t) {
  float H = 0.46; vec2 s = vec2(A * 0.66, H + 0.08);
  vec3 c = sky(u, s, t);
  c = mix(c, vec3(1.6, 1.3, 0.85), smoothstep(0.118, 0.108, length(u - s)));
  if (u.y < H) {
    float d = 0.09 / (H - u.y + 0.012);
    vec2 p = vec2((u.x - s.x) * d * 7.0, d * 9.0);
    float w = wave(p * 0.55, t * 0.7), w2 = wave(p * 0.55 + vec2(0.0, 0.09), t * 0.7), n = (w2 - w) * 5.0;
    vec2 r = vec2(u.x + n * 0.05, 2.0 * H - u.y + abs(n) * 0.16);
    c = sky(r, s, t) * vec3(0.5, 0.42, 0.52);
    c = mix(c, vec3(0.04, 0.07, 0.17), 0.35 + 0.35 * smoothstep(0.0, H, H - u.y));
    float path = exp(-abs(u.x - s.x + n * 0.05) * (7.5 - 8.0 * (H - u.y)));
    c += vec3(1.0, 0.56, 0.24) * path * (0.22 + smoothstep(0.3, 0.72, w + n * 0.3) * 1.7);
    c += vec3(1.0, 0.66, 0.4) * smoothstep(0.02, 0.0, H - u.y) * 0.25 * path;
  }
  return c;
}`,
  // Above the clouds.
  clouds: `
vec3 scene(vec2 u, float A, float t) {
  vec2 s = vec2(A * 0.74, 0.86);
  vec3 c = mix(vec3(0.62, 0.82, 1.0), vec3(0.1, 0.34, 0.82), smoothstep(0.35, 1.05, u.y));
  float d = length(u - s); c += vec3(1.0, 0.86, 0.66) * (exp(-d * 4.0) * 0.8 + smoothstep(0.075, 0.06, d));
  for (int i = 0; i < 6; i++) {
    float f = float(i), z = f / 5.0, lump, sp = 0.012 + z * 0.05, k = 2.9 - z * 1.7;
    vec2 p = vec2(u.x * k + t * sp * k + f * 13.1, u.y * k * 1.5 - f * 0.7);
    float n = fbm(p + fbm(p * 1.7 + t * 0.03) * 0.55);
    lump = noise(vec2(u.x * k * 0.62 + t * sp * k + f * 5.7, f * 3.0));
    float top = 0.62 - z * 0.56 + (lump - 0.42) * (0.5 - z * 0.1) + (n - 0.5) * 0.42;
    float m = smoothstep(-0.015, 0.075 + z * 0.03, top - u.y);
    float l = fbm(p + vec2(0.13, 0.17)); float lit = clamp(0.78 + (n - l) * 3.0 + (u.y - top) * 2.1, 0.0, 1.0);
    vec3 g = mix(vec3(0.36, 0.46, 0.8), vec3(1.16, 1.1, 1.06), lit);
    g = mix(g, vec3(1.0, 0.76, 0.72), (1.0 - lit) * 0.35 * exp(-abs(u.x - s.x)));
    c = mix(c, mix(g, vec3(0.74, 0.87, 1.0), (1.0 - z) * 0.3), m);
  }
  return c;
}`,
  // Northern lights over snowy peaks and a still lake.
  aurora: `
vec3 air(vec2 u, float A, float t) {
  vec3 c = mix(vec3(0.03, 0.13, 0.2), vec3(0.01, 0.02, 0.08), smoothstep(0.35, 1.0, u.y));
  c += stars(u, t) * vec3(0.8, 0.92, 1.0);
  for (int i = 0; i < 3; i++) {
    float f = float(i), x = u.x * (0.9 + f * 0.25) + f * 4.0;
    float b = 0.5 + f * 0.08 + (noise(vec2(x * 1.1 + t * 0.05, t * 0.06 + f)) - 0.5) * 0.36;
    float y = u.y - b, rays = 0.45 + 0.55 * noise(vec2(x * 16.0 + noise(vec2(x * 3.0, t * 0.2)) * 5.0, t * 0.35 + f));
    float g = smoothstep(-0.03, 0.03, y) * exp(-max(y, 0.0) * (4.2 + f)) * rays * (0.5 + 0.7 * noise(vec2(x * 1.4 - t * 0.09, f * 9.0)));
    c += mix(vec3(0.1, 1.0, 0.56), vec3(0.48, 0.2, 0.95), smoothstep(0.02, 0.4, y)) * g * 1.15;
  }
  return c;
}
vec3 land(vec2 u, float A, float t) {
  vec3 c = air(u, A, t);
  for (int i = 0; i < 2; i++) {
    float f = float(i), k = 1.15 + f * 0.6, sd = 2.0 + f * 9.0;
    float y = 0.47 - f * 0.05 + (ridge(u.x * k + 1.7 + f * 3.0, sd) - 0.5) * (0.62 - f * 0.34) - f * 0.02;
    float y2 = 0.47 - f * 0.05 + (ridge((u.x + 0.02) * k + 1.7 + f * 3.0, sd) - 0.5) * (0.62 - f * 0.34) - f * 0.02;
    float sl = clamp((y2 - y) * 22.0 + (fbm(u * vec2(16.0, 9.0) + f) - 0.5) * 2.2, -1.0, 1.0);
    vec3 g = mix(vec3(0.03, 0.07, 0.13), vec3(0.42, 0.72, 0.76), smoothstep(-0.1, 0.8, sl) * smoothstep(0.3, 0.48, u.y + 0.06));
    if (i == 1) g = mix(vec3(0.01, 0.03, 0.05), g, 0.3);
    c = mix(c, g, smoothstep(0.005, -0.005, u.y - y));
  }
  return c;
}
vec3 scene(vec2 u, float A, float t) {
  float H = 0.33; if (u.y > H) return land(u, A, t);
  float d = H - u.y; vec2 r = vec2(u.x + (noise(vec2(u.x * 5.0, d * 60.0 - t * 0.5)) - 0.5) * 0.05 * (0.3 + d * 4.0), H + d * 1.25);
  return land(r, A, t) * vec3(0.5, 0.62, 0.72) + vec3(0.0, 0.02, 0.03) + vec3(0.2, 0.6, 0.5) * exp(-d * 90.0) * 0.25;
}`,
  // A meadow in the evening wind, seeds drifting over it.
  meadow: `
vec3 scene(vec2 u, float A, float t) {
  vec2 s = vec2(A * 0.72, 0.6); float d = length(u - s);
  vec3 c = mix(vec3(1.0, 0.84, 0.5), vec3(0.42, 0.66, 0.74), smoothstep(0.45, 1.1, u.y));
  c += vec3(1.0, 0.8, 0.42) * exp(-d * 2.8) * 0.65; c = mix(c, vec3(1.55, 1.45, 1.15), smoothstep(0.1, 0.084, d));
  float hl = 0.5 + 0.07 * sin(u.x * 1.6 + 0.8) + 0.03 * sin(u.x * 4.1);
  float tr = hl + 0.05 * fbm(vec2(u.x * 14.0, 2.0)) * smoothstep(0.4, 0.6, noise(vec2(u.x * 2.0, 5.0)));
  c = mix(c, vec3(0.62, 0.62, 0.34), smoothstep(0.006, -0.006, u.y - tr));
  for (int i = 0; i < 9; i++) {
    float f = float(i), z = f / 8.0, k = mix(70.0, 16.0, z);
    float base = 0.47 - z * 0.42 + 0.03 * sin(u.x * 1.3 + f * 1.7);
    float gust = noise(vec2(u.x * 1.2 - t * 0.55, f * 0.3)) - 0.35;
    float hgt = mix(0.06, 0.3, z), up = clamp((u.y - base) / hgt, 0.0, 1.0);
    float x = (u.x - gust * hgt * 0.95 * up * up) * k + f * 31.0;
    float id = floor(x), r = h1(id + f * 53.0), px = abs(fract(x) - 0.5 - (r - 0.5) * 0.4);
    float blade = step(u.y, base + hgt * (0.35 + 0.65 * r)) * smoothstep(0.34 * (1.0 - up / (0.35 + 0.65 * r)) + 0.02, 0.0, px - 0.06);
    float m = max(step(u.y, base), blade);
    vec3 g = mix(vec3(0.74, 0.7, 0.3), vec3(0.09, 0.22, 0.09), pow(z, 0.7)) * (0.65 + 0.5 * up + 0.25 * r);
    g += vec3(1.0, 0.72, 0.25) * exp(-abs(u.x - s.x) * 1.5) * (0.16 + up * 0.3) * (1.0 - z * 0.6);
    c = mix(c, g, m);
    float fy = base + hgt * (0.35 + 0.65 * r); vec2 q = vec2((fract(x) - 0.5 - (r - 0.5) * 0.4) / k, u.y - fy);
    float fl = step(0.74, r) * smoothstep(0.011 + z * 0.011, 0.007 + z * 0.008, length(q));
    vec3 fc = h1(id + 7.0) > 0.5 ? vec3(1.0, 0.36, 0.26) : vec3(1.0, 0.94, 0.82);
    c = mix(c, fc * (0.9 - z * 0.12), fl);
  }
  for (int i = 0; i < 14; i++) {
    float f = float(i), v = 0.03 + h1(f) * 0.05;
    vec2 b = vec2(mod(h1(f + 2.0) * A + t * v, A + 0.2) - 0.1, 0.45 + h1(f + 5.0) * 0.48 + sin(t * 0.5 + f * 2.0) * 0.04);
    c += vec3(1.0, 0.95, 0.8) * smoothstep(0.013, 0.002, length(u - b)) * 0.9;
  }
  return c;
}`,
  // A snow-capped mountain, its reflection, and blossom in the wind.
  blossom: `
vec3 land(vec2 u, float A, float t) {
  vec3 c = mix(vec3(1.0, 0.82, 0.82), vec3(0.46, 0.6, 0.9), smoothstep(0.35, 1.05, u.y));
  c = mix(c, vec3(1.0, 0.95, 0.95), smoothstep(0.5, 0.75, fbm(vec2(u.x * 1.4 - t * 0.015, u.y * 5.5))) * 0.6);
  float x = u.x - A * 0.62, y = 0.32 + 0.56 * exp(-abs(x) * 1.75) - 0.05 * smoothstep(0.06, 0.0, abs(x)) + (fbm(vec2(u.x * 9.0, 1.0)) - 0.5) * 0.02;
  float sh = fbm(vec2(x * 13.0 / (0.35 + abs(x)), u.y * 2.2)), snow = smoothstep(-0.05, 0.05, u.y - 0.585 - (sh - 0.5) * 0.3);
  vec3 g = mix(vec3(0.34, 0.4, 0.64), vec3(0.98, 0.97, 1.0), snow) * (x > 0.0 ? 1.0 : 0.86) * (0.86 + sh * 0.26);
  g = mix(vec3(0.9, 0.78, 0.86), g, smoothstep(0.3, 0.58, u.y));
  c = mix(c, g, smoothstep(0.005, -0.005, u.y - y));
  float f = 0.36 + 0.05 * fbm(vec2(u.x * 3.0, 7.0)) + 0.02 * noise(vec2(u.x * 30.0, 3.0));
  float b = fbm(u * vec2(20.0, 34.0)); vec3 tree = mix(vec3(0.72, 0.4, 0.58), vec3(1.0, 0.72, 0.8), smoothstep(0.3, 0.68, b + (u.y - f) * 2.0 + 0.06));
  return mix(c, tree, smoothstep(0.006, -0.006, u.y - f - (b - 0.5) * 0.045));
}
vec3 scene(vec2 u, float A, float t) {
  float H = 0.35; vec3 c;
  if (u.y > H) c = land(u, A, t);
  else { float d = H - u.y; vec2 r = vec2(u.x + (noise(vec2(u.x * 4.0, d * 55.0 - t * 0.6)) - 0.5) * 0.045 * (0.3 + d * 4.0), H + d * 1.45); c = land(r, A, t) * vec3(0.72, 0.76, 0.88); }
  for (int i = 0; i < 26; i++) {
    float f = float(i), z = 0.4 + h1(f) * 0.9;
    vec2 b = vec2(mod(h1(f + 2.0) * (A + 0.4) + t * 0.09 * z + sin(t * 0.8 + f) * 0.05, A + 0.3) - 0.15, 1.1 - mod(h1(f + 6.0) * 1.2 + t * 0.065 * z, 1.2));
    float a = t * (0.6 + h1(f + 8.0)) + f; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (u - b); q.y /= 0.35 + 0.45 * abs(sin(a * 1.3));
    c = mix(c, mix(vec3(1.0, 0.62, 0.74), vec3(1.0, 0.86, 0.9), h1(f + 3.0)), smoothstep(0.021 * z, 0.015 * z, length(q)) * 0.95);
  }
  return c;
}`,
  // Night in the desert, a ringed planet rising.
  desert: `
vec3 scene(vec2 u, float A, float t) {
  vec3 c = mix(vec3(0.3, 0.13, 0.32), vec3(0.015, 0.015, 0.07), smoothstep(0.35, 0.95, u.y));
  float band = exp(-pow((u.y - 0.78 + (u.x - A * 0.5) * 0.16) * 4.2, 2.0)), n = fbm(u * 3.2 + vec2(t * 0.006, 0.0));
  c += band * (vec3(0.5, 0.34, 0.8) * n + vec3(0.95, 0.55, 0.45) * pow(n, 3.0) * 1.7) * 0.75;
  c += (stars(u, t) + band * stars(u * 1.7 + 4.0, t) * 0.8) * vec3(1.0, 0.95, 0.9);
  vec2 o = vec2(A * 0.72, 0.64 + sin(t * 0.12) * 0.012), q = u - o; float r = 0.215, d = length(q);
  vec2 e = mat2(0.94, 0.34, -0.34, 0.94) * q; float ed = length(vec2(e.x, e.y * 4.6)); 
  float ring = smoothstep(0.29, 0.31, ed) * smoothstep(0.46, 0.44, ed) * (0.45 + 0.55 * noise(vec2(ed * 90.0, 1.0)));
  vec3 rc = vec3(1.0, 0.8, 0.62);
  c += vec3(1.0, 0.5, 0.35) * exp(-max(d - r, 0.0) * 9.0) * 0.22;
  c = mix(c, rc * 0.9, ring * 0.8 * step(0.0, e.y));
  if (d < r) {
    vec3 N = vec3(q / r, sqrt(max(1.0 - d * d / (r * r), 0.0))); float l = clamp(dot(N, normalize(vec3(-0.65, 0.45, 0.6))), 0.0, 1.0);
    float lat = e.y / r * 5.0 + fbm(vec2(e.x * 6.0 + t * 0.05, e.y * 16.0)) * 1.5;
    vec3 g = mix(vec3(0.86, 0.42, 0.3), vec3(1.0, 0.8, 0.56), 0.5 + 0.5 * sin(lat * 2.4)) * (0.05 + 1.1 * l);
    c = mix(c, g, smoothstep(r, r - 0.006, d));
  }
  c = mix(c, rc * 0.9, ring * 0.85 * step(e.y, 0.0));
  float sh = fract(t * 0.09); vec2 a = vec2(A * 0.08 + sh * 5.0, 0.98 - sh * 1.6), v = u - a; float al = dot(v, normalize(vec2(-5.0, 1.6)));
  c += vec3(1.0) * smoothstep(0.004, 0.0, abs(dot(v, normalize(vec2(1.6, 5.0))))) * smoothstep(0.3, 0.0, al) * step(0.0, al);
  for (int i = 0; i < 3; i++) {
    float f = float(i), x = u.x * (0.9 - f * 0.12) + f * 2.3; float y = 0.42 - f * 0.12 + 0.075 * sin(x * 1.7 + f) + 0.04 * sin(x * 3.3 + 1.0);
    float cr = cos(x * 1.7 + f) + 0.5 * cos(x * 3.3 + 1.0), rp = 0.5 + 0.5 * sin((u.y - y) * 240.0 + u.x * 26.0 + fbm(u * 6.0) * 6.0);
    vec3 g = mix(vec3(0.12, 0.05, 0.16), vec3(0.8, 0.36, 0.28), smoothstep(-0.7, 1.2, cr) * exp((u.y - y) * 3.2)) * (0.94 + rp * 0.1) * (1.0 - f * 0.2);
    g += vec3(1.0, 0.6, 0.4) * smoothstep(0.012, 0.0, y - u.y) * 0.3;
    c = mix(c, g, smoothstep(0.004, -0.004, u.y - y));
  }
  return c;
}`,
} as const;

/** What to show before the first frame, or where there is no WebGL. */
const STILLS: Record<keyof typeof SCENES, string> = {
  sunrise: "linear-gradient(#3d6bb8, #ffa861 55%, #0d1f29)",
  ocean: "linear-gradient(#332466, #ff8033 54%, #0a122b)",
  clouds: "linear-gradient(#1a57d1, #9ed1ff 50%, #e8edff)",
  aurora: "linear-gradient(#030514, #1aa870 50%, #082133)",
  meadow: "linear-gradient(#6ba8bd, #ffd680 50%, #173817)",
  blossom: "linear-gradient(#7599e6, #ffd1d1 60%, #8f9cc4)",
  desert: "linear-gradient(#040412, #4d2152 55%, #cc5c47)",
};

const MODEL_SCENES: Record<string, keyof typeof SCENES> = {
  "Veo 3 Fast": "sunrise",
  "Veo 3 Quality": "ocean",
  "Sora 2": "clouds",
  "Kling 3.0": "aurora",
  "Seedance 2": "meadow",
  "Seedance 2.5": "blossom",
  "Grok Imagine": "desert",
};

export function ModelScene({ model, className }: { model: string; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const name = MODEL_SCENES[model] ?? "sunrise";

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!canvas || !gl) return;

    const program = gl.createProgram()!;
    const shaders = ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, LIB + SCENES[name] + MAIN]] as const).map(([type, source]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    const buffer = gl.createBuffer();
    const dispose = () => {
      shaders.forEach((shader) => gl.deleteShader(shader));
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    };
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (process.env.NODE_ENV !== "production") console.error("ModelScene", name, gl.getShaderInfoLog(shaders[1]));
      dispose();
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uResolution = gl.getUniformLocation(program, "R");
    const uTime = gl.getUniformLocation(program, "T");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = 0;
    let last = 0;
    let visible = true;

    const draw = (now: number) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      // Starts a little way in, so nothing begins from an empty sky.
      gl.uniform1f(uTime, 20 + (still ? 0 : (now - start) / 1000));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = "1";
    };
    // 30 frames a second is plenty for slow weather, and kind to the battery.
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 32) return;
      last = now;
      draw(now);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (visible && !still) frame = requestAnimationFrame(loop);
    };
    const fit = () => {
      const ratio = sharpness(2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) return;
      canvas.width = width;
      canvas.height = height;
      draw(performance.now());
    };
    const resize = new ResizeObserver(fit);
    const forget = onLight(fit);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    resize.observe(canvas);
    seen.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      forget();
      resize.disconnect();
      seen.disconnect();
      dispose();
    };
  }, [name]);

  return (
    <span aria-hidden className={cn("block", className)} style={{ background: STILLS[name] }}>
      <canvas key={name} ref={canvasRef} className="block h-full w-full opacity-0 transition-opacity duration-500" />
    </span>
  );
}
