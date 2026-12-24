import * as esbuild from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function emitDeclarations() {
  const tsc = resolve(root, "node_modules/typescript/lib/tsc.js");
  const result = spawnSync(process.execPath, [tsc, "-p", "tsconfig.json"], {
    cwd: root,
    stdio: "inherit"
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

await rm(resolve(root, "dist"), { recursive: true, force: true });
await mkdir(resolve(root, "dist"), { recursive: true });
await mkdir(resolve(root, "browser"), { recursive: true });

await esbuild.build({
  absWorkingDir: root,
  entryPoints: [resolve(root, "src/index.ts")],
  outfile: resolve(root, "dist/index.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  external: ["@octolo/js-ui", "@octolo/js-overlay"],
  sourcemap: true,
  logLevel: "warning"
});

await esbuild.build({
  absWorkingDir: root,
  entryPoints: [resolve(root, "src/index.ts")],
  outfile: resolve(root, "browser/js-builder.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "JSBuilder",
  platform: "browser",
  target: "es2022",
  logLevel: "warning"
});

emitDeclarations();
