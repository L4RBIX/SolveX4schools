import { withdrawLearner } from "@schools/primary/roster";
import { attemptsOf, unlockCard } from "@schools/primary/teacher";
import { jsonBody, NO_STORE, primaryLearnerAccess } from "@schools/primary/teacher-access";

/**
 * One learner of the class, for their teacher.
 *
 * GET    → { attempts: [...] }  history, newest first
 * POST   { action: "unlock" }    lets a locked card take picture codes again
 * DELETE                         takes them out of the class; their card stops working, their work stays
 */
export const runtime = "nodejs";

type Ctx = { params: Promise<{ classId: string; userId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { classId, userId } = await params;
  const a = await primaryLearnerAccess(classId, userId);
  if (a instanceof Response) return a;
  return Response.json({ attempts: await attemptsOf(a.sql, a.schoolId, userId) }, { headers: NO_STORE });
}

export async function POST(req: Request, { params }: Ctx) {
  const { classId, userId } = await params;
  const a = await primaryLearnerAccess(classId, userId);
  if (a instanceof Response) return a;
  const body = await jsonBody<{ action?: unknown }>(req);
  if (body instanceof Response) return body;
  if (body.action !== "unlock") return Response.json({ error: "invalid_action" }, { status: 400 });
  await unlockCard(a.sql, userId);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { classId, userId } = await params;
  const a = await primaryLearnerAccess(classId, userId);
  if (a instanceof Response) return a;
  await withdrawLearner(a.sql, a.schoolId, classId, userId);
  return Response.json({ ok: true });
}
