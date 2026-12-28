import test from "node:test";
import assert from "node:assert/strict";
import { cleanAppPath } from "@/lib/client/app-pathname";

test("the server's address and the browser's name the same screen", () => {
  assert.equal(cleanAppPath("/app"), "/");
  assert.equal(cleanAppPath("/app/scripts"), "/scripts");
  assert.equal(cleanAppPath("/scripts"), "/scripts");
  assert.equal(cleanAppPath("/apple"), "/apple");
});
