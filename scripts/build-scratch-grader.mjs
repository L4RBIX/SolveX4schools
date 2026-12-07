#!/usr/bin/env node
/**
 * build-scratch-grader.mjs — bundle the grader worker beside the VM bundle.
 *
 * The worker is TypeScript in `schools/primary/grader/`; Node needs one
 * plain file it can start as a thread. The VM bundle stays a separate file
 * (`scratch-grader-vm.cjs`, from `sync-scratch-assets.mjs`) and is required at
 * runtime, so the AGPL VM and our code remain separate files.
 */
import { build } from "esbuild";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "vendor", "scratch", "grader-worker.cjs");

await build({
  entryPoints: [path.join(ROOT, "schools", "primary", "grader", "worker.ts")],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22",
  outfile: OUT,
  logLevel: "warning",
});

const vm = path.join(ROOT, "vendor", "scratch", "scratch-grader-vm.cjs");
console.log(`[scratch-grader] worker → ${path.relative(ROOT, OUT)}${existsSync(vm) ? "" : " (VM bundle missing: run sync-scratch-assets)"}`);
