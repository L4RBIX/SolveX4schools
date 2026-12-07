import { createRequire } from "node:module";
import path from "node:path";
import type { VmModule } from "./run";

/**
 * Where the grader's Scratch VM bundle lives.
 *
 * Not in git: `scripts/sync-scratch-assets.mjs` puts it at
 * `vendor/scratch/scratch-grader-vm.cjs` with the editor build, from the
 * pinned SolveX fork of scratch-editor. `SCRATCH_GRADER_VM` overrides the path
 * for working against a local build of the fork.
 */
export function vmBundlePath(): string {
  return process.env.SCRATCH_GRADER_VM ?? path.join(process.cwd(), "vendor", "scratch", "scratch-grader-vm.cjs");
}

let cached: VmModule | null = null;

export function loadVmModule(): VmModule {
  if (!cached) {
    const require = createRequire(import.meta.url);
    cached = require(vmBundlePath()) as VmModule;
  }
  return cached;
}
