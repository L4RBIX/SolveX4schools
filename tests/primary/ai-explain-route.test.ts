import { beforeAll, describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";

/**
 * "Explain it another way" over HTTP, with the mock provider: only after the
 * child's own failed check, only for a learner, never in a mock test, rate
 * limited, writes nothing — and nothing about the child reaches the provider.
 */

process.env.LEARNING_DATA_DIR = "memory://";
process.env.PRIMARY_AI_PROVIDER = "mock";

let cookieToken = "";
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "sx_session" && cookieToken ? { value: cookieToken } : undefined),
    set: () => {},
  }),
}));

type Sql = import("@schools/store/sql").SqlExecutor;
type Task = import("@schools/primary/content/types").PrimaryTask;
let sql: Sql;

const explainRoute = () => import("../../src/app/api/primary/explain/[taskId]/route");
const checkRoute = () => import("../../src/app/api/primary/check/[taskId]/route");

const SCHOOL = "ai-school";
const tokens: Record<string, string> = {};
const ids: Record<string, string> = {};
let classA = "";
let choice: Extract<Task, { kind: "choice" }>;
let mockChoice: Extract<Task, { kind: "choice" }>;
let mockLesson = "";

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const p = (taskId: string) => ({ params: Promise.resolve({ taskId }) });
const as = (who: string) => {
  cookieToken = tokens[who] ?? "";
};
const ask = (locale: "ru" | "kk" = "ru") =>
  new Request("http://localhost/x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale }) });
const answer = (a: unknown) =>
  new Request("http://localhost/x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answer: a }) });
const attemptCount = async (userId: string) =>
  Number((await sql.query<{ n: number }>(`select count(*)::int as n from primary_attempts where user_id = $1`, [userId])).rows[0]!.n);

async function session(key: string, userId: string) {
  const token = randomUUID();
  await sql.query(`insert into school_sessions (session_id, token_hash, user_id, expires_at) values ($1, $2, $3, now() + interval '1 hour')`, [
    randomUUID(),
    hash(token),
    userId,
  ]);
  tokens[key] = token;
  ids[key] = userId;
}

beforeAll(async () => {
  sql = (await (await import("@schools/store")).getStoreHandle()).sql;
  const roster = await import("@schools/primary/roster");
  const { lessonsFor } = await import("@schools/primary/content");
  const g3 = lessonsFor(3);
  choice = g3.filter((l) => l.kind !== "mock").flatMap((l) => l.tasks).find((t) => t.kind === "choice") as typeof choice;
  const mock = g3.find((l) => l.kind === "mock" && l.tasks.some((t) => t.kind === "choice"))!;
  mockLesson = mock.id;
  mockChoice = mock.tasks.find((t) => t.kind === "choice") as typeof mockChoice;

  const teacherId = randomUUID();
  await sql.query(
    `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt, must_change_password)
     values ($1, $2, 'teacher', 'ai-teach', 'ai-teach', 'x', 'y', false)`,
    [teacherId, SCHOOL],
  );
  await session("teach", teacherId);
  classA = (await roster.createPrimaryClass(sql, SCHOOL, teacherId, "3Б", 3)).classId;
  const [a, b] = await roster.addLearners(sql, SCHOOL, classA, ["Айдана Ерланқызы", "Берик Сапаров"]);
  await session("kidA", a.userId);
  await session("kidB", b.userId);
}, 60_000);

const wrongId = () => choice.options.find((o) => o.id !== choice.correct)!.id;

describe("explain, as a learner", () => {
  it("is refused before the child has tried", async () => {
    as("kidA");
    const res = await (await explainRoute()).POST(ask(), p(choice.id));
    expect(res.status).toBe(409);
  });

  it("rewords the hint after a failed check, in ru and kk, and writes nothing", async () => {
    as("kidA");
    expect((await (await checkRoute()).POST(answer(wrongId()), p(choice.id))).status).toBe(200);
    const before = await attemptCount(ids.kidA);

    const ru = await (await explainRoute()).POST(ask("ru"), p(choice.id));
    expect(ru.status).toBe(200);
    const body = (await ru.json()) as { text: string; source: string };
    expect(body.source).toBe("ai");
    expect(body.text).toContain(choice.hint.ru);
    expect(body.text).not.toContain(choice.options.find((o) => o.id === choice.correct)!.label.ru);

    const kk = (await (await (await explainRoute()).POST(ask("kk"), p(choice.id))).json()) as { text: string };
    expect(kk.text).toContain(choice.hint.kk);

    expect(await attemptCount(ids.kidA)).toBe(before);
  });

  it("sends the provider nothing about the child", async () => {
    const { MockProvider } = await import("@schools/primary/ai/provider");
    const spy = vi.spyOn(MockProvider.prototype, "complete");
    as("kidB");
    await (await checkRoute()).POST(answer(wrongId()), p(choice.id));
    await (await explainRoute()).POST(ask(), p(choice.id));
    expect(spy).toHaveBeenCalledTimes(1);
    const wire = JSON.stringify(spy.mock.calls[0]![0].messages);
    for (const secret of ["Берик", "Сапаров", ids.kidB, tokens.kidB, classA, SCHOOL]) expect(wire).not.toContain(secret);
    spy.mockRestore();
  });

  it("is refused once the child has got it right", async () => {
    as("kidB");
    await (await checkRoute()).POST(answer(choice.correct), p(choice.id));
    expect((await (await explainRoute()).POST(ask(), p(choice.id))).status).toBe(409);
  });

  it("is rate limited per child", async () => {
    as("kidA");
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) statuses.push((await (await explainRoute()).POST(ask(), p(choice.id))).status);
    // A burst of 3: two used above, one left, then 429.
    expect(statuses).toContain(429);
    expect(statuses.filter((s) => s === 200).length).toBeLessThanOrEqual(1);
  });

  it("is not offered in a mock test, nor to a teacher's preview", async () => {
    as("kidB");
    await (await checkRoute()).POST(answer(mockChoice.options.find((o) => o.id !== mockChoice.correct)!.id), p(mockChoice.id));
    expect((await (await explainRoute()).POST(ask(), p(mockChoice.id))).status).toBe(404);
    expect(mockLesson).toContain("mock");
    as("teach");
    expect((await (await explainRoute()).POST(ask(), p(choice.id))).status).toBe(403);
  });
});
