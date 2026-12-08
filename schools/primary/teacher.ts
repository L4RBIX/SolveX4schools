import "server-only";
import type { SessionUser } from "@schools/auth/types";
import type { SqlExecutor } from "@schools/store/sql";
import { lessonsFor } from "./content";
import type { Grade } from "./content/types";
import type { PrimaryClassSummary } from "./roster";

/**
 * Reads for the primary teacher's room. Every function takes the school and
 * class the route's guard (`requireClassAccess`) already resolved, and filters
 * on both: a class id is unique only within a school, and a learner id from the
 * URL is honoured only when that learner is in that class.
 */

/** The primary classes this person may open: their own; for an admin (the principal), every primary class of their school. */
export async function primaryClassesFor(sql: SqlExecutor, user: SessionUser): Promise<PrimaryClassSummary[]> {
  const admin = user.role === "admin";
  const r = await sql.query<{ class_id: string; name: string; grade: number; learners: number }>(
    `select c.class_id, c.name, g.grade,
            (select count(*)::int from class_enrolments e
               join school_accounts a on a.user_id = e.user_id and a.role = 'student' and a.disabled_at is null
              where e.school_id = c.school_id and e.class_id = c.class_id and e.withdrawn_at is null) as learners
       from school_classes c
       join primary_class_grades g on g.school_id = c.school_id and g.class_id = c.class_id
      where c.school_id = $1 and c.archived_at is null
        and ($3 or exists (select 1 from class_teachers t where t.school_id = c.school_id and t.class_id = c.class_id and t.user_id = $2))
      order by g.grade, c.name`,
    [user.schoolId, user.userId, admin],
  );
  return r.rows.map((x) => ({ classId: x.class_id, name: x.name, grade: x.grade as Grade, learners: x.learners }));
}

/** Does this person also have classes that are not primary (the grade-9 room)? */
export async function hasOtherClasses(sql: SqlExecutor, user: SessionUser): Promise<boolean> {
  const r = await sql.query(
    `select 1 from school_classes c
      where c.school_id = $1 and c.archived_at is null
        and not exists (select 1 from primary_class_grades g where g.school_id = c.school_id and g.class_id = c.class_id)
        and ($3 or exists (select 1 from class_teachers t where t.school_id = c.school_id and t.class_id = c.class_id and t.user_id = $2))
      limit 1`,
    [user.schoolId, user.userId, user.role === "admin"],
  );
  return r.rows.length > 0;
}

export interface AttemptView {
  attemptId: string;
  at: string;
  taskId: string;
  lessonId: string;
  objective: string;
  kind: string;
  passed: boolean;
  /** What the child was told: the grader's or the hint's ru/kk text. */
  feedback: { ru: string; kk?: string } | null;
  checks: { passed: number; total: number } | null;
  hasProject: boolean;
}

/** A learner's attempts in this school, newest first. The caller has checked they are in the class. */
export async function attemptsOf(sql: SqlExecutor, schoolId: string, userId: string, limit = 300): Promise<AttemptView[]> {
  const r = await sql.query<{
    attempt_id: string;
    created_at: string;
    task_id: string;
    lesson_id: string;
    objective: string;
    kind: string;
    passed: boolean;
    result: { feedback?: { ru: string; kk?: string } | null; checks?: { passed: number; total: number } } | string | null;
    has_project: boolean;
  }>(
    `select attempt_id, created_at, task_id, lesson_id, objective, kind, passed, result, sb3 is not null as has_project
       from primary_attempts
      where user_id = $1 and school_id = $2
      order by created_at desc
      limit $3`,
    [userId, schoolId, limit],
  );
  return r.rows.map((x) => {
    const result = typeof x.result === "string" ? (JSON.parse(x.result) as Record<string, unknown>) : (x.result ?? {});
    return {
      attemptId: x.attempt_id,
      at: new Date(x.created_at).toISOString(),
      taskId: x.task_id,
      lessonId: x.lesson_id,
      objective: x.objective,
      kind: x.kind,
      passed: x.passed,
      feedback: (result as { feedback?: AttemptView["feedback"] }).feedback ?? null,
      checks: (result as { checks?: AttemptView["checks"] }).checks ?? null,
      hasProject: x.has_project,
    };
  });
}

/**
 * The project a teacher opens for a learner's task: the latest one they
 * submitted with Check, else their autosave. Same school only.
 */
export async function projectForTeacher(
  sql: SqlExecutor,
  schoolId: string,
  userId: string,
  taskId: string,
): Promise<{ sb3: Uint8Array; source: "submitted" | "autosave"; at: string } | null> {
  const sub = await sql.query<{ sb3: Uint8Array; created_at: string }>(
    `select sb3, created_at from primary_attempts
      where user_id = $1 and school_id = $2 and task_id = $3 and sb3 is not null
      order by created_at desc limit 1`,
    [userId, schoolId, taskId],
  );
  if (sub.rows[0]) return { sb3: sub.rows[0].sb3, source: "submitted", at: new Date(sub.rows[0].created_at).toISOString() };
  const auto = await sql.query<{ sb3: Uint8Array; updated_at: string }>(
    `select p.sb3, p.updated_at from primary_projects p
       join school_accounts a on a.user_id = p.user_id and a.school_id = $2
      where p.user_id = $1 and p.task_id = $3`,
    [userId, schoolId, taskId],
  );
  return auto.rows[0] ? { sb3: auto.rows[0].sb3, source: "autosave", at: new Date(auto.rows[0].updated_at).toISOString() } : null;
}

/** Lets a locked card accept picture codes again without re-issuing it. */
export async function unlockCard(sql: SqlExecutor, userId: string) {
  await sql.query(`update primary_login_cards set failed_tries = 0, locked_until = null where user_id = $1`, [userId]);
}

/* ------------------------------------------------------------------- CSV */

const csvCell = (v: string | number) => {
  const s = String(v);
  // Formula injection: a name starting with = + - @ would run in Excel.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/**
 * The class's practice results as CSV for Excel: UTF-8 with BOM, «;» as the
 * separator (what Russian-locale Excel expects), one row per learner and task
 * of the grade. Practice only — there is no mark column, because there is no
 * mark.
 */
export async function practiceCsv(sql: SqlExecutor, schoolId: string, classId: string, className: string, grade: Grade): Promise<string> {
  const learners = await sql.query<{ user_id: string; display_name: string }>(
    `select a.user_id, a.display_name from class_enrolments e
       join school_accounts a on a.user_id = e.user_id and a.role = 'student'
      where e.school_id = $1 and e.class_id = $2 and e.withdrawn_at is null
      order by a.display_name`,
    [schoolId, classId],
  );
  const stats = await sql.query<{ user_id: string; task_id: string; tries: number; passed: boolean; tries_to_pass: number | null; last_at: string }>(
    `with ordered as (
       select p.user_id, p.task_id, p.passed, p.created_at,
              row_number() over (partition by p.user_id, p.task_id order by p.created_at) as n
         from primary_attempts p
         join class_enrolments e on e.user_id = p.user_id and e.school_id = $1 and e.class_id = $2 and e.withdrawn_at is null
        where p.school_id = $1
     )
     select user_id, task_id, count(*)::int as tries, bool_or(passed) as passed,
            min(n) filter (where passed)::int as tries_to_pass, max(created_at) as last_at
       from ordered group by user_id, task_id`,
    [schoolId, classId],
  );
  const cell = new Map(stats.rows.map((s) => [`${s.user_id}:${s.task_id}`, s]));
  const lessons = lessonsFor(grade);
  const date = (iso: string) => new Date(iso).toLocaleString("ru-RU", { timeZone: "Asia/Almaty", dateStyle: "short", timeStyle: "short" });

  const rows: (string | number)[][] = [
    ["Класс", "Ученик", "Уроки КТП", "Дата урока", "Тема урока", "Задание", "ЦО", "Попыток", "Выполнено", "С попытки", "Последняя попытка"],
  ];
  for (const l of learners.rows) {
    for (const lesson of lessons) {
      for (const t of lesson.tasks) {
        const c = cell.get(`${l.user_id}:${t.id}`);
        rows.push([
          className,
          l.display_name,
          `${lesson.ktp[0]}–${lesson.ktp[1]}`,
          lesson.date.split("-").reverse().join("."),
          lesson.title.ru,
          t.title.ru,
          t.objective,
          c?.tries ?? 0,
          c ? (c.passed ? "да" : "нет") : "не начинал",
          c?.tries_to_pass ?? "",
          c ? date(c.last_at) : "",
        ]);
      }
    }
  }
  return "﻿" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
}
