import { issueCards, learnersOf } from "@schools/primary/roster";
import { jsonBody, NO_STORE, primaryClassAccess } from "@schools/primary/teacher-access";

/**
 * Print cards. POST { userIds?: string[], onlyMissing?: boolean }
 *   → { cards: [{ userId, displayName, token, pictures }] }
 *
 * The tokens and picture codes exist in this response only; the database keeps
 * hashes. Issuing a card to a learner who had one replaces it — the old card
 * stops working at once (that is how a lost card is dealt with).
 */
export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ classId: string }> }) {
  const a = await primaryClassAccess((await params).classId);
  if (a instanceof Response) return a;
  const body = await jsonBody<{ userIds?: unknown; onlyMissing?: unknown }>(req);
  if (body instanceof Response) return body;
  let ids: string[] | undefined;
  if (body.userIds !== undefined) {
    if (!Array.isArray(body.userIds) || !body.userIds.every((x) => typeof x === "string") || body.userIds.length > 100) {
      return Response.json({ error: "invalid_user_ids" }, { status: 400 });
    }
    ids = body.userIds as string[];
  }
  if (body.onlyMissing === true) {
    const missing = (await learnersOf(a.sql, a.schoolId, a.classId)).filter((l) => !l.hasCard).map((l) => l.userId);
    ids = ids ? ids.filter((id) => missing.includes(id)) : missing;
  }
  const cards = await issueCards(a.sql, a.schoolId, a.classId, a.user.userId, ids);
  return Response.json({ cards, className: a.className, grade: a.grade }, { headers: NO_STORE });
}
