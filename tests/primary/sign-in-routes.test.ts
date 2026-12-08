import { beforeAll, describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";

/**
 * The primary sign-in routes, end to end against a real database: a card's
 * QR token or a picture code at the class door becomes a session for exactly
 * that child, and nothing else does.
 */

process.env.LEARNING_DATA_DIR = "memory://";

let cookieToken = "";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "sx_session" && cookieToken ? { value: cookieToken } : undefined),
    set: () => {},
  }),
}));

type Sql = import("@schools/store/sql").SqlExecutor;
let sql: Sql;
let roster: typeof import("@schools/primary/roster");
let cardRoute: typeof import("../../src/app/api/auth/card/route");
let doorRoute: typeof import("../../src/app/api/auth/door/[door]/route");

const SCHOOL = "signin-school";
let teacher = "";
let classId = "";
let otherClassId = "";
let door = "";
let cards: { userId: string; token: string; pictures: number[]; displayName: string }[] = [];
let neighbour: { userId: string; token: string; pictures: number[] };

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const req = (body: unknown) =>
  new Request("http://localhost/x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const params = (d: string) => ({ params: Promise.resolve({ door: d }) });

function sessionFrom(res: Response): string | null {
  const raw = res.headers.get("set-cookie") ?? "";
  const m = /sx_session=([^;]+)/.exec(raw);
  return m ? decodeURIComponent(m[1]) : null;
}

async function sessionUser(token: string): Promise<string | null> {
  const r = await sql.query<{ user_id: string }>(
    `select user_id from school_sessions where token_hash = $1 and revoked_at is null and expires_at > now()`,
    [hash(token)],
  );
  return r.rows[0]?.user_id ?? null;
}

beforeAll(async () => {
  const handle = await (await import("@schools/store")).getStoreHandle();
  sql = handle.sql;
  roster = await import("@schools/primary/roster");
  cardRoute = await import("../../src/app/api/auth/card/route");
  doorRoute = await import("../../src/app/api/auth/door/[door]/route");

  teacher = randomUUID();
  await sql.query(
    `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt, must_change_password)
     values ($1, $2, 'teacher', 'teach-signin', 'Учитель', 'x', 'y', false)`,
    [teacher, SCHOOL],
  );
  classId = (await roster.createPrimaryClass(sql, SCHOOL, teacher, "1А", 1)).classId;
  otherClassId = (await roster.createPrimaryClass(sql, SCHOOL, teacher, "1Б", 1)).classId;
  await roster.addLearners(sql, SCHOOL, classId, ["Әлия Серікова", "Тимур", "Дана"]);
  await roster.addLearners(sql, SCHOOL, otherClassId, ["Сосед"]);
  cards = await roster.issueCards(sql, SCHOOL, classId, teacher);
  [neighbour] = await roster.issueCards(sql, SCHOOL, otherClassId, teacher);
  door = await roster.openDoor(sql, SCHOOL, classId, teacher);
}, 60_000);

describe("POST /api/auth/card", () => {
  it("a live card signs in exactly its learner and sends them to /primary", async () => {
    const res = await cardRoute.POST(req({ token: cards[0].token }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, redirectTo: "/primary" });
    const token = sessionFrom(res);
    expect(token).toBeTruthy();
    expect(await sessionUser(token!)).toBe(cards[0].userId);
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly/i);
  });

  it("an unknown or malformed token is 401/400 with the same body and no cookie", async () => {
    for (const token of ["A".repeat(43), "nope"]) {
      const res = await cardRoute.POST(req({ token }));
      expect([400, 401]).toContain(res.status);
      expect(sessionFrom(res)).toBeNull();
      expect(((await res.json()) as { error: string }).error).toBe("invalid_card");
    }
    expect((await cardRoute.POST(req({}))).status).toBe(400);
    const bad = await cardRoute.POST(new Request("http://localhost/x", { method: "POST", body: "{" }));
    expect(bad.status).toBe(400);
  });

  it("a re-issued card's old token no longer signs in", async () => {
    const old = cards[1];
    const [fresh] = await roster.issueCards(sql, SCHOOL, classId, teacher, [old.userId]);
    expect((await cardRoute.POST(req({ token: old.token }))).status).toBe(401);
    const ok = await cardRoute.POST(req({ token: fresh.token }));
    expect(ok.status).toBe(200);
    cards[1] = { ...fresh };
  });

  it("hammering one token is rate limited, not an oracle", async () => {
    const token = "B".repeat(43);
    const statuses: number[] = [];
    for (let i = 0; i < 10; i++) statuses.push((await cardRoute.POST(req({ token }))).status);
    expect(statuses).toContain(429);
    expect(statuses.filter((s) => s === 200)).toHaveLength(0);
  });

  it("signing in on a shared computer revokes the previous child's session", async () => {
    const first = sessionFrom(await cardRoute.POST(req({ token: cards[2].token })))!;
    expect(await sessionUser(first)).toBe(cards[2].userId);
    cookieToken = first;
    const second = sessionFrom(await cardRoute.POST(req({ token: cards[0].token })))!;
    cookieToken = "";
    expect(await sessionUser(first)).toBeNull();
    expect(await sessionUser(second)).toBe(cards[0].userId);
  });
});

describe("/api/auth/door/[door]", () => {
  it("GET lists first names only, never surnames or usernames", async () => {
    const res = await doorRoute.GET(new Request("http://localhost/x"), params(door));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { className: string; grade: number; learners: { userId: string; name: string }[] };
    expect(body.className).toBe("1А");
    expect(body.grade).toBe(1);
    expect(body.learners.map((l) => l.name).sort()).toEqual(["Дана", "Тимур", "Әлия С."]);
    const text = JSON.stringify(body);
    expect(text).not.toContain("Серікова");
    expect(text).not.toMatch(/username|1a-0/);
  });

  it("GET of an unknown door is 404", async () => {
    expect((await doorRoute.GET(new Request("http://localhost/x"), params("zzzzzzzzzzzzzzzz"))).status).toBe(404);
  });

  it("the right three pictures sign in", async () => {
    const c = cards[0];
    const res = await doorRoute.POST(req({ userId: c.userId, pictures: c.pictures }), params(door));
    expect(res.status).toBe(200);
    expect(await sessionUser(sessionFrom(res)!)).toBe(c.userId);
  });

  it("a learner from another class is refused at this door even with their own code", async () => {
    const res = await doorRoute.POST(req({ userId: neighbour.userId, pictures: neighbour.pictures }), params(door));
    expect(res.status).toBe(401);
    expect(sessionFrom(res)).toBeNull();
  });

  it("malformed bodies are 400", async () => {
    for (const body of [{}, { userId: cards[0].userId }, { userId: "x", pictures: [0, 0, 0] }, { userId: cards[0].userId, pictures: [0, 0, 9] }]) {
      expect((await doorRoute.POST(req(body), params(door))).status).toBe(400);
    }
  });

  it("wrong codes end in a lock (423) or the bucket (429), never in a session", async () => {
    const c = cards[1];
    const wrong = c.pictures.map((n, i) => (i === 2 ? (n + 1) % 9 : n));
    const statuses: number[] = [];
    for (let i = 0; i < 8; i++) {
      const res = await doorRoute.POST(req({ userId: c.userId, pictures: wrong }), params(door));
      statuses.push(res.status);
      expect(sessionFrom(res)).toBeNull();
    }
    expect(statuses.slice(0, 4).every((s) => s === 401)).toBe(true);
    expect(statuses[4]).toBe(423);
    expect(statuses.slice(5).every((s) => s === 423 || s === 429)).toBe(true);
    // The teacher re-issues the card: the lock is gone.
    const [fresh] = await roster.issueCards(sql, SCHOOL, classId, teacher, [c.userId]);
    await sql.query(`delete from rate_limit_bucket where bucket_key like 'door:%'`);
    const ok = await doorRoute.POST(req({ userId: c.userId, pictures: fresh.pictures }), params(door));
    expect(ok.status).toBe(200);
  });

  it("a closed door signs nobody in", async () => {
    await roster.closeDoor(sql, SCHOOL, classId);
    const c = cards[0];
    expect((await doorRoute.POST(req({ userId: c.userId, pictures: c.pictures }), params(door))).status).toBe(401);
    expect((await doorRoute.GET(new Request("http://localhost/x"), params(door))).status).toBe(404);
  });
});
