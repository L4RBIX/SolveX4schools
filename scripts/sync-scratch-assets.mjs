#!/usr/bin/env node
/**
 * sync-scratch-assets.mjs — put the Scratch editor under `public/scratch/`
 * and the grader's VM bundle under `vendor/scratch/`.
 *
 * Both are built from the SolveX fork of scratch-editor (AGPL-3.0; blocks
 * Apache-2.0). They are not committed: the editor build is ~100 MB, for the
 * same reasons `sync-cpp17-assets.mjs` gives for the C++ toolchain.
 *
 * ## Sources, in order
 *
 * 1. `SCRATCH_EDITOR_DIR` — a local checkout of the fork with
 *    `npm run build:solvex` (scratch-gui) and `.solvex/build.sh`
 *    (scratch-vm) already run. For working on the editor itself.
 * 2. A pinned release artifact: `ARTIFACT.url` with `ARTIFACT.sha256`,
 *    verified before anything is written. Not set yet — the fork is not
 *    published. Until it is, a build without (1) skips Scratch.
 *
 * ## The asset library
 *
 * The editor fetches every costume, backdrop and sound from `library/` beside
 * itself (the fork's `SolvexStorage`), never from scratch.mit.edu. The files
 * come from `SCRATCH_LIBRARY_DIR` (default `~/solvex-primary-work/scratch-library`,
 * filled by `mirror-scratch-library.mjs`, every file md5-verified there), plus
 * SolveX's own costumes from `schools/primary/art/`, each copied under its md5
 * name (the registry `grader/own-art.ts` holds the same md5s).
 *
 * ## Skipping is not failing — unless told otherwise
 *
 * A deployment without the editor still serves every other page; the Scratch
 * lesson pages say the editor is not installed. `SCRATCH_REQUIRED=1` turns a
 * missing editor into a failed build, for the deployment that needs it.
 */
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_OUT = path.join(ROOT, "public", "scratch");
const VENDOR_OUT = path.join(ROOT, "vendor", "scratch");

/** Filled in when the fork's first release is published. */
const ARTIFACT = { url: null, sha256: null };

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function fromLocal(dir) {
  const gui = path.join(dir, "packages", "scratch-gui", "build-solvex");
  const vm = path.join(dir, "packages", "scratch-vm", ".solvex", "dist", "scratch-grader-vm.cjs");
  if (!(await exists(path.join(gui, "index.html")))) {
    throw new Error(`${gui}/index.html missing — run \`npm run build:solvex\` in packages/scratch-gui`);
  }
  if (!(await exists(vm))) {
    throw new Error(`${vm} missing — run \`.solvex/build.sh\` in packages/scratch-vm`);
  }
  await rm(PUBLIC_OUT, { recursive: true, force: true });
  await cp(gui, PUBLIC_OUT, { recursive: true, filter: (src) => !src.endsWith(".map") });
  await mkdir(VENDOR_OUT, { recursive: true });
  await cp(vm, path.join(VENDOR_OUT, "scratch-grader-vm.cjs"));
  console.log(`[scratch] editor and grader VM synced from ${dir}`);
}

async function syncLibrary() {
  const dir = path.resolve(
    process.env.SCRATCH_LIBRARY_DIR ?? path.join(process.env.HOME ?? "", "solvex-primary-work", "scratch-library"),
  );
  const out = path.join(PUBLIC_OUT, "library");
  if (!(await exists(path.join(dir, "manifest.json")))) {
    if (await exists(out)) return console.log("[scratch] using the asset library already in public/scratch/library");
    const msg = `[scratch] no asset library at ${dir} — run scripts/mirror-scratch-library.mjs; costumes will not load`;
    if (process.env.SCRATCH_REQUIRED === "1") throw new Error(msg);
    return console.warn(msg);
  }
  const manifest = JSON.parse(await readFile(path.join(dir, "manifest.json"), "utf8"));
  await mkdir(out, { recursive: true });
  await cp(dir, out, { recursive: true, filter: (src) => !src.endsWith("manifest.json") });
  const art = path.join(ROOT, "schools", "primary", "art");
  for (const file of (await readdir(art)).filter((f) => f.endsWith(".svg"))) {
    const bytes = await readFile(path.join(art, file));
    await writeFile(path.join(out, `${createHash("md5").update(bytes).digest("hex")}.svg`), bytes);
  }
  const have = new Set(await readdir(out));
  const missing = manifest.filter((f) => !have.has(f));
  if (missing.length) throw new Error(`[scratch] asset library incomplete: ${missing.length} of ${manifest.length} missing`);
  console.log(`[scratch] asset library: ${have.size} files in public/scratch/library`);
}

const local = process.env.SCRATCH_EDITOR_DIR;
if (local) {
  await fromLocal(path.resolve(local));
} else if (ARTIFACT.url) {
  throw new Error("[scratch] release artifacts are not wired yet");
} else if (await exists(path.join(PUBLIC_OUT, "index.html"))) {
  console.log("[scratch] using the editor already in public/scratch");
} else if (process.env.SCRATCH_REQUIRED === "1") {
  throw new Error("[scratch] SCRATCH_REQUIRED=1 but no editor source: set SCRATCH_EDITOR_DIR");
} else {
  console.warn("[scratch] no editor source; Scratch lessons will report the editor as not installed");
}

if (await exists(path.join(PUBLIC_OUT, "index.html"))) await syncLibrary();
