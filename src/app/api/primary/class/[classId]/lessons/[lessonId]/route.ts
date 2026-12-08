import { findLesson } from "@schools/primary/content";
import { setLessonState } from "@schools/primary/store";
import { jsonBody, primaryClassAccess } from "@schools/primary/teacher-access";

/** Open or close a lesson for the class. PUT { open: boolean }. */
export const runtime = "nodejs";

export async function PUT(req: Request, { params }: { params: Promise<{ classId: string; lessonId: string }> }) {
  const { classId, lessonId } = await params;
  const a = await primaryClassAccess(classId);
  if (a instanceof Response) return a;
  const lesson = findLesson(lessonId);
  if (!lesson || lesson.grade !== a.grade) return Response.json({ error: "not_found" }, { status: 404 });
  const body = await jsonBody<{ open?: unknown }>(req);
  if (body instanceof Response) return body;
  if (typeof body.open !== "boolean") return Response.json({ error: "invalid_body" }, { status: 400 });
  await setLessonState(a.sql, a.schoolId, classId, lessonId, body.open, a.user.userId);
  return Response.json({ lessonId, open: body.open });
}
