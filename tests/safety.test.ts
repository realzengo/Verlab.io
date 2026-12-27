import test from "node:test";
import assert from "node:assert/strict";
import { streamText } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { safeNextPath } from "@/lib/safe-next";
import { streamTextOrThrow } from "@/lib/server/stream-text";

test("sign-in only returns to a path on this site", () => {
  assert.equal(safeNextPath("/library?tab=video#top"), "/library?tab=video#top");
  assert.equal(safeNextPath("/oauth/authorize?redirect_uri=https%3A%2F%2Fclaude.ai%2Fcb"), "/oauth/authorize?redirect_uri=https%3A%2F%2Fclaude.ai%2Fcb");
  for (const bad of [null, "", "@evil.com", ".evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "https://evil.com", "javascript:alert(1)"]) {
    assert.equal(safeNextPath(bad), "/app", String(bad));
  }
});

const refused = () => new MockLanguageModelV4({ doStream: async () => { throw new Error("no balance"); } });

test("a refused model call throws instead of ending as an empty script", async () => {
  let plain = "";
  for await (const chunk of streamText({ model: refused(), prompt: "x", maxRetries: 0, onError() {} }).textStream) plain += chunk;
  assert.equal(plain, "", "the library itself stays quiet, which is why the wrapper exists");
  await assert.rejects(async () => {
    for await (const chunk of streamTextOrThrow({ model: refused(), prompt: "x", maxRetries: 0 })) void chunk;
  }, /no balance/);
});
