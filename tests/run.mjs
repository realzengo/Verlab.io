// Bundles every tests/*.test.ts with esbuild (it reads the "@/" alias from
// tsconfig) and hands the result to Node's own test runner.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const out = mkdtempSync(join(process.cwd(), "node_modules/.verlab-tests-"));
try {
  const files = readdirSync("tests").filter((name) => /^[\w-]+\.test\.ts$/.test(name));
  await build({
    entryPoints: files.map((name) => join("tests", name)),
    outdir: out,
    outExtension: { ".js": ".mjs" },
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    plugins: [{ name: "next-server", setup: (b) => { b.onResolve({ filter: /^next\/(server|navigation)$/ }, ({ path }) => ({ path: `${path}.js`, external: true })); } }, { name: "server-only", setup: (b) => { b.onResolve({ filter: /^server-only$/ }, () => ({ path: "server-only", namespace: "empty" })); b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "" })); } }],
  });
  const run = spawnSync(process.execPath, ["--test", ...readdirSync(out).map((name) => join(out, name))], { stdio: "inherit" });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(out, { recursive: true, force: true });
}
