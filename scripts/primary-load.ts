/**
 * LOCAL load test of the primary school: N children starting a lesson at once.
 *
 *   npx tsx scripts/primary-load-seed.ts                       # once
 *   LEARNING_DATA_DIR=.data/load SCHOOL_ID=load-test npx next start -p 3212   # a production build
 *   npx tsx scripts/primary-load.ts --users 25 --seconds 60   # then 50, 100
 *
 * Refuses any base URL that is not localhost: it is never pointed at a school.
 *
 * Every simulated child, within the first five seconds (the bell rings):
 *   1. signs in with their QR card (POST /api/auth/card)
 *   2. opens /primary and the lesson page
 *   3. loads the Scratch editor (index.html + solvex.js, gzip) — once, as a
 *      browser with an empty cache would
 *   4. reads their autosave
 * and then, until the time is up, a pace several times a real lesson's:
 *   - autosaves every ~3 s (a real editor: 1.5 s after a change, when changing)
 *   - presses Check on the Scratch task every ~12 s (wrong, then right…)
 *   - answers a choice question every ~20 s
 * One teacher per class polls the progress table every 15 s, as the room does.
 *
 * Prints, per operation: count, errors, p50 / p95 / p99 / max latency, and
 * writes the same to .data/load/report-<users>.json.
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { LoadFixture } from "./primary-load-seed";

const argv = process.argv.slice(2);
const arg = (flag: string, fallback: string) => {
  const i = argv.indexOf(`--${flag}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const BASE = arg("base", "http://localhost:3212");
const USERS = Number(arg("users", "25"));
const SECONDS = Number(arg("seconds", "60"));
const EDITOR = arg("editor", "yes") === "yes";

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error(`Refusing: ${BASE} is not localhost. Load tests run locally only.`);
  process.exit(1);
}

type Sample = { ms: number; ok: boolean; status: number; bytes: number };
const samples = new Map<string, Sample[]>();
const statuses = new Map<string, Map<number, number>>();

function record(op: string, s: Sample) {
  if (!samples.has(op)) samples.set(op, []);
  samples.get(op)!.push(s);
  const m = statuses.get(op) ?? new Map<number, number>();
  m.set(s.status, (m.get(s.status) ?? 0) + 1);
  statuses.set(op, m);
}

async function timed(op: string, url: string, init: RequestInit = {}, okStatuses = [200, 204]): Promise<Response | null> {
  const t0 = performance.now();
  try {
    const res = await fetch(BASE + url, { ...init, redirect: "manual" });
    const body = await res.arrayBuffer();
    record(op, { ms: performance.now() - t0, ok: okStatuses.includes(res.status), status: res.status, bytes: body.byteLength });
    const empty = res.status === 204 || res.status === 304 || body.byteLength === 0;
    return new Response(empty ? null : body, { status: res.status, headers: res.headers });
  } catch {
    record(op, { ms: performance.now() - t0, ok: false, status: 0, bytes: 0 });
    return null;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = (ms: number) => ms * (0.7 + Math.random() * 0.6);

async function child(f: LoadFixture, i: number, until: number) {
  const me = f.learners[i];
  const task = f.tasks[me.grade];
  await sleep(Math.random() * 5000);

  const signIn = await timed("card sign-in", "/api/auth/card", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: me.token }),
  });
  const cookie = (signIn?.headers.getSetCookie() ?? []).map((c) => c.split(";")[0]).join("; ");
  if (!cookie.includes("sx_session=")) return;
  const h = { cookie };

  await timed("GET /primary", "/primary", { headers: h });
  await timed("GET lesson page", `/primary/${task.lessonId}`, { headers: h });
  if (EDITOR) {
    await timed("editor index.html", "/scratch/index.html", { headers: h });
    await timed("editor solvex.js (gzip)", "/scratch/solvex.js", { headers: { ...h, "accept-encoding": "gzip" } });
  }
  await timed("GET autosave", `/api/primary/project/${task.scratch}`, { headers: h });

  const wrong = new TextEncoder().encode(task.wrong);
  const right = new TextEncoder().encode(task.reference);
  let nextSave = Date.now() + jitter(3000);
  let nextCheck = Date.now() + jitter(12_000);
  let nextChoice = Date.now() + jitter(20_000);
  let checks = 0;
  while (Date.now() < until) {
    const now = Date.now();
    if (now >= nextSave) {
      nextSave = now + jitter(3000);
      await timed("PUT autosave", `/api/primary/project/${task.scratch}`, {
        method: "PUT",
        headers: { ...h, "content-type": "application/x.scratch.sb3" },
        body: checks % 2 ? right : wrong,
      });
    } else if (now >= nextCheck) {
      nextCheck = now + jitter(12_000);
      const res = await timed(
        "POST check (Scratch)",
        `/api/primary/check/${task.scratch}`,
        { method: "POST", headers: { ...h, "content-type": "application/x.scratch.sb3" }, body: checks++ % 2 ? right : wrong },
        [200],
      );
      if (res?.status === 200) {
        const v = (await res.json()) as { passed: boolean };
        if (v.passed !== (checks % 2 === 0)) record("grader verdict wrong", { ms: 0, ok: false, status: 0, bytes: 0 });
      }
    } else if (now >= nextChoice) {
      nextChoice = now + jitter(20_000);
      await timed("POST check (choice)", `/api/primary/check/${task.choice}`, {
        method: "POST",
        headers: { ...h, "content-type": "application/json" },
        body: JSON.stringify({ answer: task.correct }),
      }, [200]);
    } else {
      await sleep(Math.min(nextSave, nextCheck, nextChoice) - now);
    }
  }
}

async function teacher(f: LoadFixture, t: LoadFixture["teachers"][number], until: number) {
  const h = { cookie: `sx_session=${t.session}` };
  while (Date.now() < until) {
    await timed("teacher progress poll", `/api/primary/class/${t.classId}`, { headers: h });
    await sleep(15_000);
  }
}

function pct(sorted: number[], p: number) {
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0;
}

async function main() {
  const f = JSON.parse(await readFile(resolve(".data/load/fixture.json"), "utf8")) as LoadFixture;
  if (USERS > f.learners.length) throw new Error(`fixture has ${f.learners.length} learners; reseed with --students`);
  // Spread children over the classes as a real school would: 25 → one class, 100 → four.
  const picked = Array.from({ length: USERS }, (_, i) => i);
  const classes = new Set(picked.map((i) => f.learners[i].classId));
  const until = Date.now() + SECONDS * 1000;
  const started = Date.now();
  await Promise.all([
    ...picked.map((i) => child(f, i, until)),
    ...f.teachers.filter((t) => classes.has(t.classId)).map((t) => teacher(f, t, until)),
  ]);
  const wall = (Date.now() - started) / 1000;

  const rows = [...samples.entries()].map(([op, list]) => {
    const ms = list.map((s) => s.ms).sort((a, b) => a - b);
    return {
      op,
      count: list.length,
      errors: list.filter((s) => !s.ok).length,
      statuses: Object.fromEntries(statuses.get(op) ?? []),
      p50: Math.round(pct(ms, 0.5)),
      p95: Math.round(pct(ms, 0.95)),
      p99: Math.round(pct(ms, 0.99)),
      max: Math.round(ms.at(-1) ?? 0),
      kbAvg: Math.round(list.reduce((a, s) => a + s.bytes, 0) / Math.max(1, list.length) / 1024),
    };
  });
  const report = { base: BASE, users: USERS, classes: classes.size, seconds: SECONDS, wallSeconds: Math.round(wall), rows };
  console.log(`\n${USERS} children (${classes.size} classes), ${SECONDS}s, ${BASE}`);
  console.log("operation".padEnd(28), "count".padStart(6), "err".padStart(5), "p50".padStart(6), "p95".padStart(6), "p99".padStart(6), "max".padStart(6), "  statuses");
  for (const r of rows) {
    console.log(
      r.op.padEnd(28),
      String(r.count).padStart(6),
      String(r.errors).padStart(5),
      String(r.p50).padStart(6),
      String(r.p95).padStart(6),
      String(r.p99).padStart(6),
      String(r.max).padStart(6),
      " ",
      JSON.stringify(r.statuses),
    );
  }
  await writeFile(resolve(`.data/load/report-${USERS}.json`), JSON.stringify(report, null, 2));
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
