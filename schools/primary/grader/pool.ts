import "server-only";
import path from "node:path";
import * as workerThreads from "node:worker_threads";
import type { Worker } from "node:worker_threads";
import type { GradeResult, GradingSpec } from "./grade";
import type { GradeJob } from "./worker";

/**
 * The server's handle on the grader workers.
 *
 * A small pool of worker threads per server process, each started on first
 * use and replaced when it dies or overruns. Each worker grades one job at a
 * time. A job that has not answered in `TIMEOUT_MS` of WALL time terminates
 * its worker: the fake clock bounds stage time, but nothing else bounds CPU
 * spent inside one frame, and a stuck grader must not hold up every other
 * child in the class. With two workers, one stuck project leaves the other
 * grading the class.
 *
 * Measured (130 reference solutions, warm worker): p50 4 ms, p95 38 ms,
 * max 80 ms; a cold worker answers its first job in ~120 ms.
 */

const TIMEOUT_MS = 5_000;

/** `SCRATCH_GRADER_WORKERS`, 1–8; two by default. Each costs ~60 MB idle, up to the heap ceiling under load. */
export function poolSize(): number {
  const n = Number(process.env.SCRATCH_GRADER_WORKERS ?? 2);
  return Number.isInteger(n) ? Math.min(8, Math.max(1, n)) : 2;
}

/**
 * The worker's own limits. Every reference solution grades well under 64 MB;
 * a project that hoards memory (a string doubled forty times, speech in a
 * no-refresh loop, a zip that inflates to gigabytes) hits the heap ceiling,
 * and V8 kills the WORKER (ERR_WORKER_OUT_OF_MEMORY), not the server. The job
 * fails as grader_crashed and the next job gets a fresh worker.
 *
 * `env` is empty on purpose: the worker gets none of the server's secrets
 * (database URL, API keys), so nothing a project could ever make it print
 * includes them.
 */
export const WORKER_OPTIONS = {
  resourceLimits: { maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 32, stackSizeMb: 4 },
  env: {},
} as const;

/**
 * Jobs waiting for a worker. A hundred children pressing Check together is a
 * hundred jobs of ~40 ms; past this many something is wrong, and a child is
 * better told "try again in a moment" than left watching a spinner.
 */
const MAX_QUEUE = 150;

export type PoolError = "grader_timeout" | "grader_crashed" | "grader_busy";
export type PoolResult = GradeResult | { ok: false; error: PoolError; detail: string };

interface Job {
  project: Uint8Array;
  spec: GradingSpec;
  resolve: (r: PoolResult) => void;
}

interface Slot {
  worker: Worker | null;
  /**
   * The one job this worker has. Jobs are sent one at a time so the timeout
   * measures THIS job's grading — started when it was sent, not when it was
   * queued — and a long queue cannot time out the jobs at its tail.
   */
  running: { id: number; job: Job; timer: NodeJS.Timeout; worker: Worker } | null;
}

const slots: Slot[] = [];
let nextId = 1;
const queue: Job[] = [];

export function workerPath(): string {
  return process.env.SCRATCH_GRADER_WORKER ?? path.join(process.cwd(), "vendor", "scratch", "grader-worker.cjs");
}

function finish(slot: Slot, result: PoolResult) {
  if (!slot.running) return;
  clearTimeout(slot.running.timer);
  const { job } = slot.running;
  slot.running = null;
  job.resolve(result);
  pump();
}

function workerFor(slot: Slot): Worker {
  if (slot.worker) return slot.worker;
  // Loaded by path at runtime, never bundled. Turbopack treats a literal
  // `new Worker(path)` as a worker entry and, given a dynamic path, globs the
  // whole project into it (it died on AGENTS.md); reaching the constructor
  // through a lookup keeps it out of the bundler's sight.
  const WorkerCtor = Reflect.get(workerThreads, "Worker") as typeof Worker;
  const w = new WorkerCtor(workerPath(), { ...WORKER_OPTIONS, env: { ...WORKER_OPTIONS.env } });
  w.on("message", (msg: { id: number; result?: GradeResult; crash?: string }) => {
    if (!slot.running || slot.running.id !== msg.id) return;
    finish(slot, msg.result ?? { ok: false, error: "grader_crashed", detail: msg.crash ?? "no result" });
  });
  const died = (detail: string) => {
    if (slot.worker === w) slot.worker = null;
    if (slot.running?.worker === w) finish(slot, { ok: false, error: "grader_crashed", detail });
  };
  w.on("error", (err) => died(String(err)));
  w.on("exit", () => died("worker exited"));
  w.unref();
  slot.worker = w;
  return w;
}

function pump() {
  while (slots.length < poolSize()) slots.push({ worker: null, running: null });
  for (const slot of slots) {
    if (slot.running) continue;
    const job = queue.shift();
    if (!job) return;
    const id = nextId++;
    const w = workerFor(slot);
    const timer = setTimeout(() => {
      // Only the stuck job fails. The worker is replaced; the queue carries on.
      if (slot.worker === w) slot.worker = null;
      finish(slot, { ok: false, error: "grader_timeout", detail: `no answer in ${TIMEOUT_MS} ms` });
      void w.terminate();
    }, TIMEOUT_MS);
    slot.running = { id, job, timer, worker: w };
    const message: GradeJob = { id, project: job.project, spec: job.spec };
    w.postMessage(message);
  }
}

export function gradeInWorker(project: Uint8Array, spec: GradingSpec): Promise<PoolResult> {
  if (queue.length >= MAX_QUEUE) {
    return Promise.resolve({ ok: false, error: "grader_busy", detail: `${queue.length} jobs queued` });
  }
  return new Promise((resolve) => {
    queue.push({ project, spec, resolve });
    pump();
  });
}
