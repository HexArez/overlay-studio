import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const outFile = resolve("src-tauri/vendor/obs-gsap.js");
mkdirSync(dirname(outFile), { recursive: true });

await build({
  entryPoints: [resolve("src/obs-gsap-entry.ts")],
  outfile: outFile,
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
});

console.log("Generated", outFile);
