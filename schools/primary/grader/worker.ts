/**
 * The grader worker thread.
 *
 * Grading replaces the global clock (see `clock.ts`), so it runs here, in a
 * thread that does nothing else, one job at a time. Bundled by
 * `scripts/build-scratch-grader.mjs` to `vendor/scratch/grader-worker.cjs`,
 * beside the VM bundle it loads.
 */
import { createRequire } from "node:module";
import path from "node:path";
import { parentPort } from "node:worker_threads";
import { grade, type GradingSpec } from "./grade";
import type { VmModule } from "./run";
import { sealNetwork } from "./sandbox";

declare const __filename: string;

export interface GradeJob {
  id: number;
  project: Uint8Array;
  spec: GradingSpec;
}

// Before the VM exists: nothing it loads may hold a reference to the real fetch.
sealNetwork();

const require_ = createRequire(__filename);
const vm = require_(path.join(path.dirname(__filename), "scratch-grader-vm.cjs")) as VmModule;

let queue: Promise<void> = Promise.resolve();

parentPort?.on("message", (job: GradeJob) => {
  queue = queue.then(async () => {
    try {
      const result = await grade(vm, job.project, job.spec);
      parentPort?.postMessage({ id: job.id, result });
    } catch (error) {
      parentPort?.postMessage({ id: job.id, crash: String(error instanceof Error ? error.stack : error) });
    }
  });
});
