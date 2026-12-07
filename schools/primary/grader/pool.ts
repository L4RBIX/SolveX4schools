import "server-only";
import path from "node:path";
import * as workerThreads from "node:worker_threads";
import type { Worker } from "node:worker_threads";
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
/**
 * Jobs waiting for the worker. A class of thirty pressing Check together is
 * thirty jobs of ~50 ms; past this many something is wrong, and a child is
 * better told "try again in a moment" than left watching a spinner.
 */
const MAX_QUEUE = 100;

export type PoolError = "grader_timeout" | "grader_crashed" | "grader_busy";
export type PoolResult = GradeResult | { ok: false; error: PoolError; detail: string };

interface Job {
  project: Uint8Array;
  spec: GradingSpec;
  resolve: (r: PoolResult) => void;
}

let worker: Worker | null = null;
let nextId = 1;
const queue: Job[] = [];
/**
 * The one job the worker has. Jobs are sent one at a time so the timeout
 * measures THIS job's grading — started when it was sent, not when it was
 * queued — and a long queue cannot time out the jobs at its tail.
 */
let running: { id: number; job: Job; timer: NodeJS.Timeout; worker: Worker } | null = null;

export function workerPath(): string {
  return process.env.SCRATCH_GRADER_WORKER ?? path.join(process.cwd(), "vendor", "scratch", "grader-worker.cjs");
}

function finish(result: PoolResult) {
  if (!running) return;
  clearTimeout(running.timer);
  const { job } = running;
  running = null;
  job.resolve(result);
  pump();
}

function getWorker(): Worker {
  if (worker) return worker;
  // Loaded by path at runtime, never bundled. Turbopack treats a literal
  // `new Worker(path)` as a worker entry and, given a dynamic path, globs the
  // whole project into it (it died on AGENTS.md); reaching the constructor
  // through a lookup keeps it out of the bundler's sight.
  const WorkerCtor = Reflect.get(workerThreads, "Worker") as typeof Worker;
  const w = new WorkerCtor(workerPath());
  w.on("message", (msg: { id: number; result?: GradeResult; crash?: string }) => {
    if (!running || running.id !== msg.id) return;
    finish(msg.result ?? { ok: false, error: "grader_crashed", detail: msg.crash ?? "no result" });
  });
  const died = (detail: string) => {
    if (worker === w) worker = null;
    if (running?.worker === w) finish({ ok: false, error: "grader_crashed", detail });
  };
  w.on("error", (err) => died(String(err)));
  w.on("exit", () => died("worker exited"));
  w.unref();
  worker = w;
  return w;
}

function pump() {
  if (running) return;
  const job = queue.shift();
  if (!job) return;
  const id = nextId++;
  const w = getWorker();
  const timer = setTimeout(() => {
    // Only the stuck job fails. The worker is replaced; the queue carries on.
    if (worker === w) worker = null;
    finish({ ok: false, error: "grader_timeout", detail: `no answer in ${TIMEOUT_MS} ms` });
    void w.terminate();
  }, TIMEOUT_MS);
  running = { id, job, timer, worker: w };
  const message: GradeJob = { id, project: job.project, spec: job.spec };
  w.postMessage(message);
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
