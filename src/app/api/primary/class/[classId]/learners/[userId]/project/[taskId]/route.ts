import { findTask } from "@schools/primary/content";
import { projectForTeacher } from "@schools/primary/teacher";
import { primaryLearnerAccess } from "@schools/primary/teacher-access";

/**
 * A learner's Scratch project for one task, for their teacher to open: the
 * last one they checked, else their autosave. Read-only — there is no PUT; the
 * teacher's player never saves into a child's slot.
 */
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ classId: string; userId: string; taskId: string }> }) {
  const { classId, userId, taskId } = await params;
  const a = await primaryLearnerAccess(classId, userId);
  if (a instanceof Response) return a;
  const found = findTask(taskId);
  if (!found || found.task.kind !== "scratch" || found.lesson.grade !== a.grade) return Response.json({ error: "not_found" }, { status: 404 });
  const p = await projectForTeacher(a.sql, a.schoolId, userId, taskId);
  if (!p) return new Response(null, { status: 204 });
  return new Response(Buffer.from(p.sb3), {
    headers: {
      "content-type": "application/x.scratch.sb3",
      "cache-control": "no-store",
      "x-project-source": p.source,
      "x-project-at": p.at,
    },
  });
}
