/**
 * Invented class activity for the principal's demo (see primary-demo-seed.ts):
 * the first lessons of the term done by most of each class, at different
 * speeds, with one task per class that is genuinely hard for them — so the
 * teacher's "difficult topics" and per-objective views have something true to
 * say. Scratch attempts carry real projects: the task's reference solution
 * when passed, one of its known-wrong programs (with the feedback the grader
 * gives it) when not. So "open the child's project" opens a program that
 * really does what its attempt row says.
 *
 * Deterministic: the same seed writes the same demo.
 */
import { randomUUID } from "node:crypto";
import type { SqlExecutor } from "../schools/store/sql";

export interface DemoClass {
  classId: string;
  grade: 1 | 2 | 3 | 4 | 5;
  learners: string[];
}

/** How many lessons of the term each demo class has "already had". */
const LESSONS_DONE = 5;

export async function seedDemoActivity(
  sql: SqlExecutor,
  schoolId: string,
  classes: DemoClass[],
  teacherId: string,
  random: () => number,
): Promise<{ attempts: number; projects: number }> {
  const { lessonsFor } = await import("../schools/primary/content");
  const { project } = await import("../schools/primary/grader/build-project");
  const { recordAttempt, saveProject, setLessonState } = await import("../schools/primary/store");
  const enc = new TextEncoder();
  const bytes = (spec: Parameters<typeof project>[0]) => enc.encode(JSON.stringify(project(spec)));

  let attempts = 0;
  let projects = 0;
  const day = 24 * 60 * 60 * 1000;
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const start = midnight.getTime() - 12 * day;

  for (const cls of classes) {
    const lessons = lessonsFor(cls.grade);
    const done = lessons.slice(0, LESSONS_DONE);
    // Lessons after the next one stay closed: the teacher opens them as the term goes.
    for (const l of lessons.slice(LESSONS_DONE + 1)) await setLessonState(sql, schoolId, cls.classId, l.id, false, teacherId);

    const tasks = done.flatMap((l, li) => l.tasks.map((t) => ({ lesson: l, task: t, li })));
    const scratchTasks = tasks.filter((x) => x.task.kind === "scratch");
    const hard = scratchTasks.length ? scratchTasks[Math.floor(random() * scratchTasks.length)].task.id : null;

    for (const [i, userId] of cls.learners.entries()) {
      // Skill 0.35–1.0; two learners per class are clearly behind, one has missed the last lessons.
      const skill = i % 7 === 3 ? 0.3 : 0.55 + random() * 0.45;
      const reach = i % 9 === 5 ? LESSONS_DONE - 2 : LESSONS_DONE;
      for (const { lesson, task, li } of tasks) {
        if (li >= reach) continue;
        if (task.kind === "learn") {
          await insert({ passed: true, answer: "understood", result: { passed: true, feedback: null } }, li, 0);
          continue;
        }
        // The hard task: most need several tries, and some give up before it works.
        const isHard = task.id === hard;
        const pPass = isHard ? Math.max(0.08, skill - 0.6) : skill;
        const maxTries = isHard ? 2 + Math.floor(random() * 4) : task.kind === "scratch" ? 5 : 3;
        let passed = false;
        for (let n = 0; n < maxTries && !passed; n++) {
          passed = random() < pPass + n * (isHard ? 0.06 : 0.12);
          if (task.kind === "scratch") {
            const wrong = task.wrong?.length ? task.wrong[Math.floor(random() * task.wrong.length)] : null;
            const sb3 = passed ? bytes(task.reference) : bytes(wrong?.project ?? task.starter);
            const total = task.checks.length;
            const feedback = passed ? null : wrong ? { ru: wrong.feedback } : task.checks[0]?.feedback ?? null;
            await insert(
              { passed, answer: null, sb3, result: { passed, feedback, checks: { passed: passed ? total : Math.max(0, total - 1), total } } },
              li,
              n,
            );
            if (passed || n === maxTries - 1) {
              await saveProject(sql, userId, task.id, sb3);
              projects++;
            }
          } else {
            const answer =
              task.kind === "choice"
                ? passed
                  ? task.correct
                  : (task.options.find((o) => o.id !== task.correct)?.id ?? task.correct)
                : task.kind === "order"
                  ? passed
                    ? task.steps.map((s) => s.id)
                    : [...task.steps.map((s) => s.id)].reverse()
                  : null;
            await insert({ passed, answer, result: { passed, feedback: passed ? null : task.hint } }, li, n);
          }
        }

        async function insert(a: { passed: boolean; answer: unknown; result: unknown; sb3?: Uint8Array }, lessonIndex: number, n: number) {
          attempts++;
          await recordAttempt(sql, {
            attemptId: randomUUID(),
            userId,
            schoolId,
            classId: cls.classId,
            taskId: task.id,
            lessonId: lesson.id,
            objective: task.objective,
            kind: task.kind,
            passed: a.passed,
            answer: a.answer,
            result: a.result,
            sb3: a.sb3 ?? null,
          });
          // Spread over the last days, in lesson order, tries a minute or two apart.
          const at = new Date(start + lessonIndex * 2 * day + 9 * 3600_000 + i * 40_000 + n * 90_000 + random() * 30_000);
          await sql.query(`update primary_attempts set created_at = $2 where attempt_id = (select attempt_id from primary_attempts where user_id = $1 order by created_at desc limit 1)`, [
            userId,
            at.toISOString(),
          ]);
        }
      }
    }
  }
  return { attempts, projects };
}
