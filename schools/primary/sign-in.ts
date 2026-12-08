import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getStore, getStoreHandle } from "@schools/store";
import { endCurrentSession, sessionCookie, startSession } from "@schools/auth/session";
import { takeToken } from "@schools/lib/rate-limit";
import { opsLog } from "@schools/ops/counters";
import { doorView, isPictureCode, learnerForCard, signInWithPictures } from "./roster";

/**
 * The two ways a primary learner signs in, shared by the API routes.
 *
 * - **card**: the QR on the child's own card carries a 256-bit token. Nobody
 *   guesses one, so the rate limit is per token and only bounds load.
 * - **door + pictures**: on the class's own page (a link the teacher puts on
 *   the board) the child taps their name and three pictures. The picture code
 *   is short; it is protected by the card's own lockout (roster.ts) AND by a
 *   bucket per door+learner here, so neither a script nor a curious classmate
 *   gets many tries.
 *
 * Both answer the same as the password route when the store is down: 503 and
 * not a word about the credential. Neither says which half was wrong.
 *
 * Signing in replaces whatever session the browser had: on a shared classroom
 * computer the previous child's session is revoked, not just overwritten.
 */

export const PRIMARY_HOME = "/primary";

const short = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 24);

function unavailable(err: unknown, event: string) {
  opsLog(event, {
    message: (err instanceof Error ? err.message : String(err)).replace(/[a-z+]+:\/\/\S*/gi, "(url)").slice(0, 200),
  });
  return NextResponse.json({ error: "service_unavailable", retryable: true }, { status: 503, headers: { "cache-control": "no-store" } });
}

function limited(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "rate_limited", retryAfterSeconds },
    { status: 429, headers: { "retry-after": String(retryAfterSeconds), "cache-control": "no-store" } },
  );
}

async function signedIn(userId: string) {
  try {
    await endCurrentSession();
  } catch {
    /* A stale cookie that cannot be revoked does not block a fresh sign-in. */
  }
  const token = await startSession(userId);
  const store = await getStore();
  await store.markLogin(userId);
  const res = NextResponse.json({ ok: true, redirectTo: PRIMARY_HOME }, { headers: { "cache-control": "no-store" } });
  res.cookies.set(sessionCookie(token));
  return res;
}

export async function cardSignIn(body: unknown): Promise<Response> {
  const token = typeof (body as { token?: unknown })?.token === "string" ? (body as { token: string }).token.trim() : "";
  if (!token) return NextResponse.json({ error: "invalid_card" }, { status: 400 });
  try {
    const limit = await takeToken(`card:${short(token)}`, { capacity: 6, refillPerMinute: 6 });
    if (!limit.ok) return limited(limit.retryAfterSeconds);
    const { sql } = await getStoreHandle();
    const userId = await learnerForCard(sql, token);
    if (!userId) return NextResponse.json({ error: "invalid_card" }, { status: 401, headers: { "cache-control": "no-store" } });
    return await signedIn(userId);
  } catch (err) {
    return unavailable(err, "auth.card_unavailable");
  }
}

export async function doorPage(door: string): Promise<Response> {
  try {
    const limit = await takeToken(`door-view:${short(door)}`, { capacity: 120, refillPerMinute: 120 });
    if (!limit.ok) return limited(limit.retryAfterSeconds);
    const { sql } = await getStoreHandle();
    const view = await doorView(sql, door);
    if (!view) return NextResponse.json({ error: "not_found" }, { status: 404, headers: { "cache-control": "no-store" } });
    return NextResponse.json(
      { className: view.className, grade: view.grade, learners: view.learners },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (err) {
    return unavailable(err, "auth.door_unavailable");
  }
}

export async function doorSignIn(door: string, body: unknown): Promise<Response> {
  const b = body as { userId?: unknown; pictures?: unknown } | null;
  const userId = typeof b?.userId === "string" ? b.userId : "";
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !isPictureCode(b?.pictures)) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }
  try {
    const limit = await takeToken(`door:${short(door)}:${userId}`, { capacity: 6, refillPerMinute: 3 });
    if (!limit.ok) return limited(limit.retryAfterSeconds);
    const { sql } = await getStoreHandle();
    const r = await signInWithPictures(sql, door, userId, b!.pictures as number[]);
    if (!r.ok) {
      if (r.reason === "locked") {
        return NextResponse.json(
          { error: "locked", retryAfterSeconds: r.retryAfterSeconds },
          { status: 423, headers: { "cache-control": "no-store" } },
        );
      }
      return NextResponse.json({ error: "invalid_code" }, { status: 401, headers: { "cache-control": "no-store" } });
    }
    return await signedIn(r.userId);
  } catch (err) {
    return unavailable(err, "auth.door_unavailable");
  }
}
