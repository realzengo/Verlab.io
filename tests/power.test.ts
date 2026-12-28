import test from "node:test";
import assert from "node:assert/strict";
import { isStruggling, POWER_INIT_SCRIPT } from "@/lib/client/power";

/** Runs the inline script as a browser with this much memory and this many cores. */
function starts(navigator: object, stored: string | null = null) {
  let light = false;
  const document = { documentElement: { setAttribute: () => (light = true) } };
  new Function("navigator", "document", "sessionStorage", POWER_INIT_SCRIPT)(navigator, document, { getItem: () => stored });
  return light;
}

test("weak devices start light, the others don't", () => {
  assert.equal(starts({ deviceMemory: 2, hardwareConcurrency: 8 }), true);
  assert.equal(starts({ deviceMemory: 4, hardwareConcurrency: 4 }), true);
  assert.equal(starts({ deviceMemory: 8, hardwareConcurrency: 2 }), true);
  assert.equal(starts({ deviceMemory: 8, hardwareConcurrency: 8, connection: { saveData: true } }), true);
  assert.equal(starts({ deviceMemory: 4, hardwareConcurrency: 8 }), false);
  assert.equal(starts({ hardwareConcurrency: 6 }), false); // an iPhone does not say its memory
  assert.equal(starts({}), false);
  assert.equal(starts({ deviceMemory: 8, hardwareConcurrency: 8 }, "1"), true);
});

test("a page capped at 30 frames is not a slow one", () => {
  assert.equal(isStruggling(30, 1010), false);
  assert.equal(isStruggling(15, 1010), true);
});
