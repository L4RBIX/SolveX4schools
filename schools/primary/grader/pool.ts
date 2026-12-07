import "server-only";
import path from "node:path";
import { Worker } from "node:worker_threads";
import type { GradeResult, GradingSpec } from "./grade";
import type { GradeJob } from "./worker";

/**
 * The server's handle on the grader worker.
 *
 * One worker per server process, started on first use and replaced when it
 * dies or overruns. A job that has not answered in `TIMEOUT_MS` of WALL time
 * terminates the worker: the fake clock bounds stage time, but nothing else
 * bounds, say, a project with ten thousand clones, and a stuck grader must not
 * hold up every other child in the class.
 */

const TIMEOUT_MS = 20_000;

export type PoolResult = GradeResult | { ok: false; error: "grader_timeout" | "grader_crashed"; detail: string };

interface Pending {
  resolve: (r: PoolResult) => void;
  timer: NodeJS.Timeout;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

export function workerPath(): string {
  return process.env.SCRATCH_GRADER_WORKER ?? path.join(process.cwd(), "vendor", "scratch", "grader-worker.cjs");
}

function failAll(error: "grader_timeout" | "grader_crashed", detail: string) {
  for (const [id, p] of pending) {
    clearTimeout(p.timer);
    p.resolve({ ok: false, error, detail });
    pending.delete(id);
  }
}

function getWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(workerPath());
  w.on("message", (msg: { id: number; result?: GradeResult; crash?: string }) => {
    const p = pending.get(msg.id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.delete(msg.id);
    p.resolve(msg.result ?? { ok: false, error: "grader_crashed", detail: msg.crash ?? "no result" });
  });
  w.on("error", (err) => {
    if (worker === w) worker = null;
    failAll("grader_crashed", String(err));
  });
  w.on("exit", () => {
    if (worker === w) worker = null;
    failAll("grader_crashed", "worker exited");
  });
  w.unref();
  worker = w;
  return w;
}

export function gradeInWorker(project: Uint8Array, spec: GradingSpec): Promise<PoolResult> {
  return new Promise((resolve) => {
    const id = nextId++;
    const w = getWorker();
    const timer = setTimeout(() => {
      // Everything queued behind the stuck job fails with it; they are retried
      // by the learner pressing Check again, against a fresh worker.
      if (worker === w) worker = null;
      failAll("grader_timeout", `no answer in ${TIMEOUT_MS} ms`);
      void w.terminate();
    }, TIMEOUT_MS);
    pending.set(id, { resolve, timer });
    const job: GradeJob = { id, project, spec };
    w.postMessage(job);
  });
}
