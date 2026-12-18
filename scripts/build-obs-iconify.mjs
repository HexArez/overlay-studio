import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const outFile = resolve("src-tauri/vendor/obs-iconify.js");
mkdirSync(dirname(outFile), { recursive: true });

await build({
  entryPoints: [resolve("src/obs-iconify-entry.ts")],
  outfile: outFile,
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  define: {
    "process.env.NODE_ENV": '"production"',
  },
});

console.log("Generated", outFile);
