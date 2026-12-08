import { closeDoor, openDoor } from "@schools/primary/roster";
import { jsonBody, NO_STORE, primaryClassAccess } from "@schools/primary/teacher-access";

/** The class door. POST { open: true } → { door } (a new link each time; the old one stops working); { open: false } → closed. */
export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const a = await primaryClassAccess((await params).classId);
  if (a instanceof Response) return a;
  const body = await jsonBody<{ open?: unknown }>(req);
  if (body instanceof Response) return body;
  if (typeof body.open !== "boolean") return Response.json({ error: "invalid_body" }, { status: 400 });
  if (!body.open) {
    await closeDoor(a.sql, a.schoolId, a.classId);
    return Response.json({ door: null }, { headers: NO_STORE });
  }
  return Response.json({ door: await openDoor(a.sql, a.schoolId, a.classId, a.user.userId) }, { headers: NO_STORE });
}
