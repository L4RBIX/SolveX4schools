import { requireClassAccess, deny } from "@schools/auth/guard";
import { getStoreHandle } from "@schools/store";
import { lessonsFor } from "@schools/primary/content";
import { OBJECTIVES } from "@schools/primary/content/objectives";
import type { Grade } from "@schools/primary/content/types";
import { classProgress, gradeOfClass, lessonStates, setGradeOfClass } from "@schools/primary/store";
import { doorOf, learnersOf } from "@schools/primary/roster";

/**
 * A primary class for its teacher: which grade it is, and per learning
 * objective (ЦО) of the KTP, who has shown it.
 *
 * GET  → { grade, lessons, objectives, roster, cells, learners, door, closed }
 *        learners: card state per child; door: the class door or null;
 *        closed: ids of lessons the teacher has closed for the class
 * PUT  { grade: 1..5 | null } → marks the class as a primary class of that grade
 *
 * Access is `requireClassAccess`: this class's teacher, or an admin of its
 * school; any other class id is a 404.
 */

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const { classId } = await params;
  const access = await requireClassAccess(classId);
  if (!access.ok) return deny(access.status, access.reason);
  const { schoolId } = access.value;

  const { sql } = await getStoreHandle();
  const grade = await gradeOfClass(sql, schoolId, classId);
  if (!grade) return Response.json({ grade: null });

  const lessons = lessonsFor(grade, { includeDrafts: false }).map((l) => ({
    id: l.id,
    ktp: l.ktp,
    date: l.date,
    title: l.title,
    kind: l.kind ?? "lesson",
    objectives: l.objectives,
    tasks: l.tasks.map((t) => ({ id: t.id, kind: t.kind, objective: t.objective, title: t.title })),
  }));
  const codes = [...new Set(lessons.flatMap((l) => l.objectives))];
  const objectives = codes.map((code) => ({ code, text: OBJECTIVES.get(code)?.text ?? { ru: code } }));
  const { roster, cells } = await classProgress(sql, schoolId, classId);
  const learners = await learnersOf(sql, schoolId, classId);
  const door = await doorOf(sql, schoolId, classId);
  const states = await lessonStates(sql, schoolId, classId);
  const closed = [...states].filter(([, open]) => !open).map(([id]) => id);

  return Response.json(
    { grade, lessons, objectives, roster, cells, learners, door, closed, at: new Date().toISOString() },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function PUT(req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const { classId } = await params;
  const access = await requireClassAccess(classId);
  if (!access.ok) return deny(access.status, access.reason);

  let body: { grade?: unknown };
  try {
    body = (await req.json()) as { grade?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const grade = body.grade;
  if (grade !== null && !(typeof grade === "number" && Number.isInteger(grade) && grade >= 1 && grade <= 5)) {
    return Response.json({ error: "invalid_grade" }, { status: 400 });
  }
  const { sql } = await getStoreHandle();
  await setGradeOfClass(sql, access.value.schoolId, classId, grade as Grade | null);
  return Response.json({ grade });
}
