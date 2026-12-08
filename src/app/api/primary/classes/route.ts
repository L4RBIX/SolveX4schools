import { requireRole, deny } from "@schools/auth/guard";
import { getStoreHandle } from "@schools/store";
import { addLearners, createPrimaryClass } from "@schools/primary/roster";
import { primaryClassesFor } from "@schools/primary/teacher";
import { jsonBody, NO_STORE, parseNames } from "@schools/primary/teacher-access";
import type { Grade } from "@schools/primary/content/types";

/**
 * GET  → { classes: [{ classId, name, grade, learners }] }  the teacher's primary classes; an admin's: the school's
 * POST { name, grade: 1..5, names?: string | string[] } → { classId }  a new class, its teacher is the caller
 */
export const runtime = "nodejs";

export async function GET() {
  const auth = await requireRole("teacher", "admin");
  if (!auth.ok) return deny(auth.status, auth.reason);
  const { sql } = await getStoreHandle();
  return Response.json({ classes: await primaryClassesFor(sql, auth.value) }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const auth = await requireRole("teacher", "admin");
  if (!auth.ok) return deny(auth.status, auth.reason);
  const body = await jsonBody<{ name?: unknown; grade?: unknown; names?: unknown }>(req);
  if (body instanceof Response) return body;
  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const grade = body.grade;
  if (!name || name.length > 32) return Response.json({ error: "invalid_name" }, { status: 400 });
  if (!(typeof grade === "number" && Number.isInteger(grade) && grade >= 1 && grade <= 5)) {
    return Response.json({ error: "invalid_grade" }, { status: 400 });
  }
  const names = body.names === undefined ? [] : parseNames(body.names);
  if (!names) return Response.json({ error: "invalid_names" }, { status: 400 });
  const { sql } = await getStoreHandle();
  const { classId } = await createPrimaryClass(sql, auth.value.schoolId, auth.value.userId, name, grade as Grade);
  if (names.length) await addLearners(sql, auth.value.schoolId, classId, names);
  return Response.json({ classId }, { status: 201 });
}
