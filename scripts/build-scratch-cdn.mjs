#!/usr/bin/env node
/**
 * Lays out the Scratch editor for a static host of its own (Cloudflare Pages),
 * for production where `NEXT_PUBLIC_SCRATCH_ORIGIN` points at that host:
 *
 *   .data/scratch-cdn/scratch/…   the editor build and library, as in public/scratch
 *   .data/scratch-cdn/_headers    the cache rules next.config.ts gives them on this site
 *
 * Then: npx wrangler pages deploy .data/scratch-cdn --project-name solvex4schools-scratch
 */
import { cp, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "public", "scratch");
const OUT = path.join(ROOT, ".data", "scratch-cdn");

await stat(path.join(SRC, "index.html")).catch(() => {
  throw new Error("public/scratch/index.html missing — run `node scripts/sync-scratch-assets.mjs` first");
});
await rm(OUT, { recursive: true, force: true });
await cp(SRC, path.join(OUT, "scratch"), { recursive: true, filter: (f) => !f.endsWith(".map") });

const forever = "  Cache-Control: public, max-age=31536000, immutable";
await writeFile(
  path.join(OUT, "_headers"),
  [
    "/scratch/library/*", forever, "",
    "/scratch/static/assets/*", forever, "",
    "/scratch/chunks/*", forever, "",
    "/scratch/static/blocks-media/*", "  Cache-Control: public, max-age=86400", "",
    // The editor only runs framed by the platform; it refuses to start otherwise.
    "/scratch/*", "  X-Content-Type-Options: nosniff", "",
  ].join("\n"),
);
console.log(`[scratch-cdn] ${path.relative(ROOT, OUT)} ready`);
