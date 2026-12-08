import { randomUUID } from "node:crypto";
import { getStoreHandle } from "@schools/store";
import { canOpenNow, primaryViewer } from "@schools/primary/access";
import { checkChoice, checkMatch, checkOrder, type AnswerVerdict } from "@schools/primary/answers";
import { findTask } from "@schools/primary/content";
import { gradeInWorker } from "@schools/primary/grader/pool";
import { inspectSb3 } from "@schools/primary/grader/sb3-limits";
import { peekTokens, takeToken } from "@schools/lib/rate-limit";
import { recordAttempt, type AttemptRow } from "@schools/primary/store";
import { opsLog } from "@schools/ops/counters";

/**
 * The Check button.
 *
 * Scratch tasks send the project as raw .sb3 bytes and are graded by running
 * them in the grader worker; choice and order tasks send JSON `{ answer }`.
 * The answer key never leaves the server, and every Check by a learner is a
 * row in `primary_attempts` — passed or not, because how many tries it took is
 * what the teacher reads.
 *
 * The response is the same shape for every kind:
 *   { passed, feedback: { ru, kk? } | null, checks?: { passed, total } }
 *
 * Every task, mock tests included, may be checked again and always answers
 * with its hint: SolveX is practice, not the school's assessment.
 */

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Per person, never per IP (one NAT per school). A child checks after each
 * change, at most every few seconds; ten in a burst and one every three
 * seconds after that never touches a real lesson. It stops an auto-clicker
 * from filling the class's grading queue and `primary_attempts` with copies
 * of one project.
 */
const CHECK_BUDGET = { capacity: 10, refillPerMinute: 20 } as const;

/**
 * Gradings that crashed or timed out. No real program does that, and each one
 * holds a grader worker for up to five seconds; two in a row, then one every
 * thirty seconds, keeps a child who built something enormous by accident
 * working and an auto-clicker from occupying a worker.
 */
const FAILED_GRADING_BUDGET = { capacity: 2, refillPerMinute: 2 } as const;

function slowDown(retryAfterSeconds: number) {
  return Response.json(
    { error: "slow_down", retryAfterSeconds },
    { status: 429, headers: { "retry-after": String(retryAfterSeconds) } },
  );
}

export async function POST(req: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const viewer = await primaryViewer();
  const found = findTask(taskId);
  if (!viewer || !found || !(await canOpenNow(viewer, found.lesson))) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const { lesson, task } = found;

  const who = viewer.user?.userId;
  if (who) {
    try {
      const take = await takeToken(`primary-check:${who}`, CHECK_BUDGET);
      if (!take.ok) return slowDown(take.retryAfterSeconds);
      if (task.kind === "scratch" && (await peekTokens(`primary-check-failed:${who}`, FAILED_GRADING_BUDGET)) < 1) {
        return slowDown(Math.ceil(60 / FAILED_GRADING_BUDGET.refillPerMinute));
      }
    } catch {
      // The store is down: grading needs no database, so the child is not punished for it.
    }
  }

  let verdict: AnswerVerdict & { checks?: { passed: number; total: number } };
  let answer: unknown = null;
  let sb3: Uint8Array | null = null;

  if (task.kind === "scratch") {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) {
      return Response.json({ error: "too_large" }, { status: 413 });
    }
    sb3 = new Uint8Array(await req.arrayBuffer());
    if (sb3.byteLength === 0 || sb3.byteLength > MAX_BYTES) return Response.json({ error: "too_large" }, { status: 413 });
    const shape = inspectSb3(sb3);
    if (!shape.ok) {
      opsLog("primary.project_refused", { task_id: taskId, reason: shape.reason, bytes: sb3.byteLength });
      return Response.json({ error: "unreadable_project", reason: shape.reason }, { status: 422 });
    }

    const result = await gradeInWorker(sb3, { scenarios: task.scenarios, checks: task.checks, aliases: task.aliases });
    if (!result.ok) {
      if (who && (result.error === "grader_timeout" || result.error === "grader_crashed")) {
        await takeToken(`primary-check-failed:${who}`, FAILED_GRADING_BUDGET).catch(() => undefined);
      }
      opsLog("primary.grader_failed", { task_id: taskId, error: result.error, detail: result.detail.slice(0, 200) });
      // Not a judgement of the child's program, so not an attempt: nothing is recorded.
      if (result.error === "unreadable_project") return Response.json({ error: result.error }, { status: 422 });
      return Response.json({ error: result.error, retryable: true }, { status: 503 });
    }
    verdict = {
      passed: result.passed,
      feedback: result.firstFailure,
      checks: { passed: result.results.filter((r) => r.passed).length, total: result.results.length },
    };
  } else {
    let body: { answer?: unknown };
    try {
      body = (await req.json()) as { answer?: unknown };
    } catch {
      return Response.json({ error: "invalid_json" }, { status: 400 });
    }
    answer = body.answer;
    const checked =
      task.kind === "choice"
        ? checkChoice(task, answer)
        : task.kind === "order"
          ? checkOrder(task, answer)
          : task.kind === "match"
            ? checkMatch(task, answer)
            : answer === "understood"
              ? { passed: true, feedback: null }
              : null;
    if (!checked) return Response.json({ error: "invalid_answer" }, { status: 400 });
    verdict = checked;
  }

  if (viewer.mode === "learner") {
    const row: AttemptRow = {
      attemptId: randomUUID(),
      userId: viewer.user.userId,
      schoolId: viewer.placement.schoolId,
      classId: viewer.placement.classId,
      taskId,
      lessonId: lesson.id,
      objective: task.objective,
      kind: task.kind,
      passed: verdict.passed,
      answer,
      result: verdict,
      sb3,
    };
    try {
      const { sql } = await getStoreHandle();
      await recordAttempt(sql, row);
    } catch (err) {
      opsLog("primary.attempt_not_recorded", {
        task_id: taskId,
        message: (err instanceof Error ? err.message : String(err)).slice(0, 200),
      });
      return Response.json({ ...verdict, recorded: false }, { status: 200 });
    }
  }

  return Response.json({ ...verdict, recorded: viewer.mode === "learner" });
}
