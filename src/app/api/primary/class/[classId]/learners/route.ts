import { addLearners, learnersOf } from "@schools/primary/roster";
import { jsonBody, NO_STORE, parseNames, primaryClassAccess } from "@schools/primary/teacher-access";

/**
 * GET  → { learners: [{ userId, displayName, username, hasCard, cardIssuedAt, locked }] }
 * POST { names: string | string[] } → { added: [{ userId, displayName }] }
 */
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const a = await primaryClassAccess((await params).classId);
  if (a instanceof Response) return a;
  return Response.json({ learners: await learnersOf(a.sql, a.schoolId, a.classId) }, { headers: NO_STORE });
}

export async function POST(req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const a = await primaryClassAccess((await params).classId);
  if (a instanceof Response) return a;
  const body = await jsonBody<{ names?: unknown }>(req);
  if (body instanceof Response) return body;
  const names = parseNames(body.names);
  if (!names || names.length === 0) return Response.json({ error: "invalid_names" }, { status: 400 });
  return Response.json({ added: await addLearners(a.sql, a.schoolId, a.classId, names) }, { status: 201 });
}
