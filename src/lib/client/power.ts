/**
 * Light mode: the same pages with less to draw, for phones and computers that
 * cannot keep up. `<html data-light>` is the switch. It is set before the first
 * paint when the browser says the device is small (POWER_INIT_SCRIPT), and later
 * if the page really runs slowly (watchPower). CSS drops blurred glass under it,
 * canvases draw fewer pixels and half the frames, and fewer clips play at once.
 */
const KEY = "verlab-light";
const EVENT = "verlab-light";

export const POWER_INIT_SCRIPT = `
(function () {
  try {
    var n = navigator, c = n.connection || {}, m = n.deviceMemory || 8, k = n.hardwareConcurrency || 8;
    if (c.saveData || m <= 2 || k <= 2 || (m <= 4 && k <= 4) || sessionStorage.getItem("${KEY}") === "1")
      document.documentElement.setAttribute("data-light", "");
  } catch (e) {}
})();
`;

export const isLight = () => document.documentElement.hasAttribute("data-light");

/** Runs `then` if the page turns light later on. */
export function onLight(then: () => void) {
  window.addEventListener(EVENT, then, { once: true });
  return () => window.removeEventListener(EVENT, then);
}

function goLight() {
  document.documentElement.setAttribute("data-light", "");
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** Pixels to draw per CSS pixel: never more than `most`, and one in light mode. */
export const sharpness = (most: number) => Math.min(window.devicePixelRatio || 1, isLight() ? 1 : most);

/** In a canvas loop: true when light mode sits this frame out (30 a second). */
export const restsNow = (now: number, last: number) => now - last < 30 && isLight();

/** True when this share of a second's frames means the device is struggling.
 * Batteries and browsers cap a healthy page at 30, so the line is well below. */
export const isStruggling = (frames: number, ms: number) => frames / (ms / 1000) < 22;

/** Counts frames once the page has settled; three slow seconds in a row turn it light. */
export function watchPower() {
  if (isLight()) return () => {};
  let frame = 0;
  let since = 0;
  let frames = 0;
  let slow = 0;
  let good = 0;
  const count = (now: number) => {
    frame = requestAnimationFrame(count);
    frames++;
    const ms = now - since;
    if (ms < 1000) return;
    // A long gap is a page that was hidden or a laptop that slept, not a slow one.
    if (ms < 2500 && !document.hidden) {
      if (isStruggling(frames, ms)) {
        slow++;
        good = 0;
      } else {
        slow = 0;
        good++;
      }
    }
    since = now;
    frames = 0;
    if (slow >= 3) {
      stop();
      goLight();
    } else if (good >= 12) stop(); // It keeps up: stop asking.
  };
  const start = () => {
    since = performance.now();
    frame = requestAnimationFrame(count);
  };
  // Not while the page is still loading: every device is slow then.
  const wait = setTimeout(start, 5000);
  const stop = () => {
    clearTimeout(wait);
    cancelAnimationFrame(frame);
  };
  return stop;
}
