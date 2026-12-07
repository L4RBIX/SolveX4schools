import "server-only";
import type { SqlExecutor } from "@schools/store/sql";
import type { Grade } from "./content/types";

/**
 * Reads and writes for primary Scratch work (migration 0025).
 *
 * Plain functions over the SQL port rather than methods on `LearningStore`:
 * that class is the grade-9 ledger and this deliberately is not (see the
 * migration's header). Every query is keyed by the account from the session;
 * nothing here accepts a user id from a request.
 */

export interface PrimaryPlacement {
  schoolId: string;
  classId: string;
  grade: Grade;
}

/** The learner's primary class, or null when none of their classes has a grade. */
export async function placementForLearner(sql: SqlExecutor, userId: string): Promise<PrimaryPlacement | null> {
  const r = await sql.query<{ school_id: string; class_id: string; grade: number }>(
    `select e.school_id, e.class_id, g.grade
       from class_enrolments e
       join school_classes c on c.school_id = e.school_id and c.class_id = e.class_id
       join primary_class_grades g on g.school_id = e.school_id and g.class_id = e.class_id
      where e.user_id = $1 and e.withdrawn_at is null and c.archived_at is null
      order by e.enrolled_at
      limit 1`,
    [userId],
  );
  const row = r.rows[0];
  return row ? { schoolId: row.school_id, classId: row.class_id, grade: row.grade as Grade } : null;
}

export async function gradeOfClass(sql: SqlExecutor, schoolId: string, classId: string): Promise<Grade | null> {
  const r = await sql.query<{ grade: number }>(
    `select grade from primary_class_grades where school_id = $1 and class_id = $2`,
    [schoolId, classId],
  );
  return (r.rows[0]?.grade as Grade | undefined) ?? null;
}

export async function setGradeOfClass(sql: SqlExecutor, schoolId: string, classId: string, grade: Grade | null) {
  if (grade === null) {
    await sql.query(`delete from primary_class_grades where school_id = $1 and class_id = $2`, [schoolId, classId]);
    return;
  }
  await sql.query(
    `insert into primary_class_grades (school_id, class_id, grade) values ($1, $2, $3)
     on conflict (school_id, class_id) do update set grade = excluded.grade`,
    [schoolId, classId, grade],
  );
}

/* ---------------------------------------------------------------- autosave */

export async function loadProject(sql: SqlExecutor, userId: string, taskId: string): Promise<Uint8Array | null> {
  const r = await sql.query<{ sb3: Uint8Array }>(
    `select sb3 from primary_projects where user_id = $1 and task_id = $2`,
    [userId, taskId],
  );
  return r.rows[0]?.sb3 ?? null;
}

export async function saveProject(sql: SqlExecutor, userId: string, taskId: string, sb3: Uint8Array) {
  await sql.query(
    `insert into primary_projects (user_id, task_id, sb3, updated_at) values ($1, $2, $3, now())
     on conflict (user_id, task_id) do update set sb3 = excluded.sb3, updated_at = now()`,
    [userId, taskId, sb3],
  );
}

/* ---------------------------------------------------------------- attempts */

export interface AttemptRow {
  attemptId: string;
  userId: string;
  schoolId: string;
  classId: string | null;
  taskId: string;
  lessonId: string;
  objective: string;
  kind: "scratch" | "choice" | "order" | "match" | "learn";
  passed: boolean;
  answer: unknown;
  result: unknown;
  sb3: Uint8Array | null;
}

export async function recordAttempt(sql: SqlExecutor, a: AttemptRow) {
  await sql.query(
    `insert into primary_attempts
       (attempt_id, user_id, school_id, class_id, task_id, lesson_id, objective, kind, passed, answer, result, sb3)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12)`,
    [
      a.attemptId,
      a.userId,
      a.schoolId,
      a.classId,
      a.taskId,
      a.lessonId,
      a.objective,
      a.kind,
      a.passed,
      a.answer === undefined || a.answer === null ? null : JSON.stringify(a.answer),
      JSON.stringify(a.result),
      a.sb3,
    ],
  );
}

export interface TaskProgress {
  taskId: string;
  tries: number;
  passed: boolean;
}

/** Per task: how many checks, and whether any passed. */
export async function progressForLearner(sql: SqlExecutor, userId: string): Promise<Map<string, TaskProgress>> {
  const r = await sql.query<{ task_id: string; tries: number; passed: boolean }>(
    `select task_id, count(*)::int as tries, bool_or(passed) as passed
       from primary_attempts where user_id = $1 group by task_id`,
    [userId],
  );
  return new Map(r.rows.map((row) => [row.task_id, { taskId: row.task_id, tries: row.tries, passed: row.passed }]));
}

export interface ClassCell {
  userId: string;
  taskId: string;
  tries: number;
  passed: boolean;
  triesToPass: number | null;
}

export interface ClassRosterEntry {
  userId: string;
  displayName: string;
}

/** Everyone enrolled in the class, with their attempts per task. */
export async function classProgress(
  sql: SqlExecutor,
  schoolId: string,
  classId: string,
): Promise<{ roster: ClassRosterEntry[]; cells: ClassCell[] }> {
  const roster = await sql.query<{ user_id: string; display_name: string }>(
    `select a.user_id, a.display_name
       from class_enrolments e
       join school_accounts a on a.user_id = e.user_id
      where e.school_id = $1 and e.class_id = $2 and e.withdrawn_at is null and a.role = 'student'
      order by a.display_name`,
    [schoolId, classId],
  );
  /* Tries up to and including the first pass: "passed on the 3rd try" is
     what a teacher reads, and tries after a pass are a child playing. */
  const cells = await sql.query<{ user_id: string; task_id: string; tries: number; passed: boolean; tries_to_pass: number | null }>(
    `with ordered as (
       select p.user_id, p.task_id, p.passed,
              row_number() over (partition by p.user_id, p.task_id order by p.created_at) as n
         from primary_attempts p
         join class_enrolments e on e.user_id = p.user_id and e.school_id = $1 and e.class_id = $2
        where p.school_id = $1
     )
     select user_id, task_id, count(*)::int as tries, bool_or(passed) as passed,
            min(n) filter (where passed)::int as tries_to_pass
       from ordered group by user_id, task_id`,
    [schoolId, classId],
  );
  return {
    roster: roster.rows.map((r) => ({ userId: r.user_id, displayName: r.display_name })),
    cells: cells.rows.map((c) => ({
      userId: c.user_id,
      taskId: c.task_id,
      tries: c.tries,
      passed: c.passed,
      triesToPass: c.tries_to_pass,
    })),
  };
}

/* ------------------------------------------------------ lesson management */

/** Teacher's open/closed choices for a class. Absent → the lesson's default. */
export async function lessonStates(sql: SqlExecutor, schoolId: string, classId: string): Promise<Map<string, boolean>> {
  const r = await sql.query<{ lesson_id: string; open: boolean }>(
    `select lesson_id, open from primary_lesson_state where school_id = $1 and class_id = $2`,
    [schoolId, classId],
  );
  return new Map(r.rows.map((row) => [row.lesson_id, row.open]));
}

export async function setLessonState(
  sql: SqlExecutor,
  schoolId: string,
  classId: string,
  lessonId: string,
  open: boolean,
  by: string,
) {
  await sql.query(
    `insert into primary_lesson_state (school_id, class_id, lesson_id, open, changed_by)
     values ($1, $2, $3, $4, $5)
     on conflict (school_id, class_id, lesson_id) do update set open = excluded.open, changed_by = excluded.changed_by, changed_at = now()`,
    [schoolId, classId, lessonId, open, by],
  );
}

/** Lessons are open unless closed; a СОР is closed until opened. */
export function isLessonOpen(lesson: { id: string; kind?: string }, states: Map<string, boolean>): boolean {
  return states.get(lesson.id) ?? lesson.kind !== "sor";
}

/* --------------------------------------------------------------- СОР marks */

export interface SorMark {
  userId: string;
  lessonId: string;
  descriptorId: string;
  points: number;
}

export async function sorMarks(sql: SqlExecutor, schoolId: string, classId: string): Promise<SorMark[]> {
  const r = await sql.query<{ user_id: string; lesson_id: string; descriptor_id: string; points: number }>(
    `select user_id, lesson_id, descriptor_id, points from primary_sor_marks where school_id = $1 and class_id = $2`,
    [schoolId, classId],
  );
  return r.rows.map((m) => ({ userId: m.user_id, lessonId: m.lesson_id, descriptorId: m.descriptor_id, points: m.points }));
}

export async function setSorMark(
  sql: SqlExecutor,
  m: SorMark & { schoolId: string; classId: string; by: string },
) {
  await sql.query(
    `insert into primary_sor_marks (school_id, class_id, user_id, lesson_id, descriptor_id, points, marked_by)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (user_id, lesson_id, descriptor_id)
       do update set points = excluded.points, marked_by = excluded.marked_by, marked_at = now()`,
    [m.schoolId, m.classId, m.userId, m.lessonId, m.descriptorId, m.points, m.by],
  );
}

export async function clearSorMark(sql: SqlExecutor, userId: string, lessonId: string, descriptorId: string) {
  await sql.query(`delete from primary_sor_marks where user_id = $1 and lesson_id = $2 and descriptor_id = $3`, [
    userId,
    lessonId,
    descriptorId,
  ]);
}

/** How many times this learner has checked this task. */
export async function attemptCount(sql: SqlExecutor, userId: string, taskId: string): Promise<number> {
  const r = await sql.query<{ n: number }>(
    `select count(*)::int as n from primary_attempts where user_id = $1 and task_id = $2`,
    [userId, taskId],
  );
  return r.rows[0]?.n ?? 0;
}

/** The learner's latest submitted project for a task — what the teacher opens. */
export async function latestSubmission(sql: SqlExecutor, userId: string, taskId: string): Promise<Uint8Array | null> {
  const r = await sql.query<{ sb3: Uint8Array }>(
    `select sb3 from primary_attempts where user_id = $1 and task_id = $2 and sb3 is not null
      order by created_at desc limit 1`,
    [userId, taskId],
  );
  return r.rows[0]?.sb3 ?? null;
}
