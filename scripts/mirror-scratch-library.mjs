#!/usr/bin/env node
/**
 * Mirror the Scratch library (sprites, costumes, backdrops, sounds) to our own
 * storage, so the editor and the lessons never depend on assets.scratch.mit.edu
 * — a host a school network filter can block on the morning of a lesson.
 *
 * Every Scratch asset is named by the md5 of its bytes, so each download is
 * verified against its own name and a corrupt or substituted file is refused.
 *
 *   node scripts/mirror-scratch-library.mjs \
 *     --libraries ~/solvex-scratch-editor/packages/scratch-gui/src/lib/libraries \
 *     --out ~/solvex-primary-work/scratch-library
 *
 * Idempotent: files already present and verified are skipped. The output is
 * copied into public/scratch/library by `sync-scratch-assets.mjs`, together
 * with SolveX's own lesson assets from `schools/primary/assets/`.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const arg = (flag, fallback) => {
  const i = process.argv.indexOf(`--${flag}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const home = process.env.HOME ?? "";
const librariesDir = arg("libraries", path.join(home, "solvex-scratch-editor/packages/scratch-gui/src/lib/libraries"));
const outDir = arg("out", path.join(home, "solvex-primary-work/scratch-library"));
const CDN = "https://cdn.assets.scratch.mit.edu/internalapi/asset";

const files = new Set();
for (const name of ["sprites.json", "costumes.json", "backdrops.json", "sounds.json"]) {
  for (const item of JSON.parse(readFileSync(path.join(librariesDir, name), "utf8"))) {
    if (item.md5ext) files.add(item.md5ext);
    for (const c of item.costumes ?? []) files.add(c.md5ext);
    for (const s of item.sounds ?? []) files.add(s.md5ext);
  }
}

mkdirSync(outDir, { recursive: true });
const md5 = (buf) => createHash("md5").update(buf).digest("hex");
const verified = (file) => {
  const p = path.join(outDir, file);
  return existsSync(p) && md5(readFileSync(p)) === file.split(".")[0];
};

const todo = [...files].filter((f) => !verified(f));
console.log(`[mirror] ${files.size} assets, ${files.size - todo.length} already verified, ${todo.length} to fetch`);

let done = 0;
const failed = [];
async function fetchOne(file) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${CDN}/${file}/get/`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (md5(buf) !== file.split(".")[0]) throw new Error("md5 mismatch");
      writeFileSync(path.join(outDir, file), buf);
      return;
    } catch (err) {
      if (attempt === 3) failed.push(`${file}: ${err.message}`);
      else await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
}

const queue = [...todo];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      await fetchOne(queue.shift());
      if (++done % 100 === 0) console.log(`[mirror] ${done}/${todo.length}`);
    }
  }),
);

writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify([...files].sort()));
if (failed.length) {
  console.error(`[mirror] ${failed.length} failed:\n  ${failed.join("\n  ")}`);
  process.exit(1);
}
console.log(`[mirror] done: ${files.size} assets in ${outDir}`);
