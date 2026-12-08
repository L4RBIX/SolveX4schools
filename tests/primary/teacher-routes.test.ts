import { beforeAll, describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";

/**
 * The primary teacher's routes against a real database. The point is the
 * boundaries: a teacher reaches only their own classes, a principal only their
 * own school, a learner id is honoured only inside its class, and the student
 * role reaches nothing.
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
let store: typeof import("@schools/primary/store");

const R = {
  classes: () => import("../../src/app/api/primary/classes/route"),
  cls: () => import("../../src/app/api/primary/class/[classId]/route"),
  learners: () => import("../../src/app/api/primary/class/[classId]/learners/route"),
  learner: () => import("../../src/app/api/primary/class/[classId]/learners/[userId]/route"),
  project: () => import("../../src/app/api/primary/class/[classId]/learners/[userId]/project/[taskId]/route"),
  cards: () => import("../../src/app/api/primary/class/[classId]/cards/route"),
  door: () => import("../../src/app/api/primary/class/[classId]/door/route"),
  lesson: () => import("../../src/app/api/primary/class/[classId]/lessons/[lessonId]/route"),
  exportCsv: () => import("../../src/app/api/primary/class/[classId]/export/route"),
};

const SCHOOL = "room-school";
const OTHER = "room-other";
const tokens: Record<string, string> = {};
const ids: Record<string, string> = {};
let classA = "";
let classB = "";
let classOther = "";
let kidA = "";
let kidB = "";
const TASK = "g3-35-fork"; // replaced in beforeAll by a real grade-3 scratch task id

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const json = (body: unknown, method = "POST") =>
  new Request("http://localhost/x", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const get = () => new Request("http://localhost/x");
const p = <T extends Record<string, string>>(v: T) => ({ params: Promise.resolve(v) });
const as = (who: string) => {
  cookieToken = tokens[who] ?? "";
};

async function person(key: string, schoolId: string, role: "teacher" | "admin" | "student") {
  const userId = randomUUID();
  await sql.query(
    `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt, must_change_password)
     values ($1, $2, $3, $4, $4, 'x', 'y', false)`,
    [userId, schoolId, role, key],
  );
  const token = randomUUID();
  await sql.query(`insert into school_sessions (session_id, token_hash, user_id, expires_at) values ($1, $2, $3, now() + interval '1 hour')`, [
    randomUUID(),
    hash(token),
    userId,
  ]);
  tokens[key] = token;
  ids[key] = userId;
  return userId;
}

let scratchTask = TASK;

beforeAll(async () => {
  const handle = await (await import("@schools/store")).getStoreHandle();
  sql = handle.sql;
  roster = await import("@schools/primary/roster");
  store = await import("@schools/primary/store");
  const { lessonsFor } = await import("@schools/primary/content");
  scratchTask = lessonsFor(3).flatMap((l) => l.tasks).find((t) => t.kind === "scratch")!.id;

  await person("teach-a", SCHOOL, "teacher");
  await person("teach-b", SCHOOL, "teacher");
  await person("head", SCHOOL, "admin");
  await person("head-other", OTHER, "admin");
  classA = (await roster.createPrimaryClass(sql, SCHOOL, ids["teach-a"], "3А", 3)).classId;
  classB = (await roster.createPrimaryClass(sql, SCHOOL, ids["teach-b"], "3Б", 3)).classId;
  classOther = (await roster.createPrimaryClass(sql, OTHER, ids["head-other"], "3А", 3)).classId;
  [{ userId: kidA }] = await roster.addLearners(sql, SCHOOL, classA, ["Айдана Тест"]);
  [{ userId: kidB }] = await roster.addLearners(sql, SCHOOL, classB, ["Берик Тест"]);
  await roster.addLearners(sql, OTHER, classOther, ["Чужая Школа"]);
  // A student session too.
  const t = randomUUID();
  await sql.query(`insert into school_sessions (session_id, token_hash, user_id, expires_at) values ($1, $2, $3, now() + interval '1 hour')`, [
    randomUUID(),
    hash(t),
    kidA,
  ]);
  tokens.kid = t;

  await store.recordAttempt(sql, {
    attemptId: randomUUID(),
    userId: kidA,
    schoolId: SCHOOL,
    classId: classA,
    taskId: scratchTask,
    lessonId: "x",
    objective: "3.4.2.1",
    kind: "scratch",
    passed: false,
    answer: null,
    result: { passed: false, feedback: { ru: "Кот не дошёл." }, checks: { passed: 1, total: 2 } },
    sb3: new TextEncoder().encode('{"targets":[]}'),
  });
}, 60_000);

describe("who sees which classes", () => {
  it("a teacher lists only their own primary classes; a principal every primary class of their school, none of another", async () => {
    const { GET } = await R.classes();
    as("teach-a");
    expect(((await (await GET()).json()) as { classes: { classId: string }[] }).classes.map((c) => c.classId)).toEqual([classA]);
    as("head");
    expect(((await (await GET()).json()) as { classes: { classId: string }[] }).classes.map((c) => c.classId).sort()).toEqual([classA, classB].sort());
    as("head-other");
    expect(((await (await GET()).json()) as { classes: { classId: string }[] }).classes.map((c) => c.classId)).toEqual([classOther]);
    as("kid");
    expect((await GET()).status).toBe(403);
    as("");
    expect((await GET()).status).toBe(401);
  });

  it("every class route is 404 for a class the teacher does not teach, and for another school's class with the same id", async () => {
    as("teach-a");
    const checks: Promise<Response>[] = [
      (await R.cls()).GET(get(), p({ classId: classB })),
      (await R.learners()).GET(get(), p({ classId: classB })),
      (await R.learners()).POST(json({ names: ["Х"] }), p({ classId: classB })),
      (await R.cards()).POST(json({}), p({ classId: classB })),
      (await R.door()).POST(json({ open: true }), p({ classId: classB })),
      (await R.lesson()).PUT(json({ open: false }, "PUT"), p({ classId: classB, lessonId: "g3-35" })),
      (await R.exportCsv()).GET(get(), p({ classId: classB })),
      (await R.learner()).GET(get(), p({ classId: classB, userId: kidB })),
      (await R.project()).GET(get(), p({ classId: classB, userId: kidB, taskId: scratchTask })),
    ];
    for (const res of await Promise.all(checks)) expect(res.status).toBe(404);
    // Same class id, other school: the principal of OTHER cannot reach SCHOOL's 3А through it.
    as("head-other");
    expect((await (await R.learner()).GET(get(), p({ classId: classOther, userId: kidA }))).status).toBe(404);
  });

  it("a learner of another class is 404 even in a class the teacher does teach", async () => {
    as("teach-a");
    expect((await (await R.learner()).GET(get(), p({ classId: classA, userId: kidB }))).status).toBe(404);
    expect((await (await R.learner()).DELETE(get(), p({ classId: classA, userId: kidB }))).status).toBe(404);
    expect((await (await R.project()).GET(get(), p({ classId: classA, userId: kidB, taskId: scratchTask }))).status).toBe(404);
    expect(await roster.isLearnerInClass(sql, SCHOOL, classB, kidB)).toBe(true);
  });

  it("students reach none of it", async () => {
    as("kid");
    expect((await (await R.cls()).GET(get(), p({ classId: classA }))).status).toBe(403);
    expect((await (await R.cards()).POST(json({}), p({ classId: classA }))).status).toBe(403);
  });
});

describe("the teacher's own class", () => {
  it("history and the project of their learner", async () => {
    as("teach-a");
    const h = (await (await (await R.learner()).GET(get(), p({ classId: classA, userId: kidA }))).json()) as { attempts: { feedback: { ru: string }; hasProject: boolean }[] };
    expect(h.attempts).toHaveLength(1);
    expect(h.attempts[0]).toMatchObject({ feedback: { ru: "Кот не дошёл." }, hasProject: true });
    const proj = await (await R.project()).GET(get(), p({ classId: classA, userId: kidA, taskId: scratchTask }));
    expect(proj.status).toBe(200);
    expect(proj.headers.get("x-project-source")).toBe("submitted");
    expect(await proj.text()).toBe('{"targets":[]}');
    // A task of another grade is not this class's.
    const g1 = (await import("@schools/primary/content")).lessonsFor(1).flatMap((l) => l.tasks).find((t) => t.kind === "scratch")!.id;
    expect((await (await R.project()).GET(get(), p({ classId: classA, userId: kidA, taskId: g1 }))).status).toBe(404);
  });

  it("adds learners, prints cards for the new ones only, opens the door, closes a lesson", async () => {
    as("teach-a");
    const add = await (await R.learners()).POST(json({ names: "Новенький\n\nЕщё Один" }), p({ classId: classA }));
    expect(add.status).toBe(201);
    const cards = (await (await (await R.cards()).POST(json({ onlyMissing: true }), p({ classId: classA }))).json()) as { cards: { displayName: string }[] };
    expect(cards.cards.map((c) => c.displayName).sort()).toEqual(["Айдана Тест", "Ещё Один", "Новенький"].sort());
    const again = (await (await (await R.cards()).POST(json({ onlyMissing: true }), p({ classId: classA }))).json()) as { cards: unknown[] };
    expect(again.cards).toHaveLength(0);

    const door = (await (await (await R.door()).POST(json({ open: true }), p({ classId: classA }))).json()) as { door: string };
    expect(door.door).toMatch(/^[a-z0-9]{16}$/);

    const lessonId = (await import("@schools/primary/content")).lessonsFor(3)[1].id;
    expect((await (await R.lesson()).PUT(json({ open: false }, "PUT"), p({ classId: classA, lessonId }))).status).toBe(200);
    const g1Lesson = (await import("@schools/primary/content")).lessonsFor(1)[0].id;
    expect((await (await R.lesson()).PUT(json({ open: false }, "PUT"), p({ classId: classA, lessonId: g1Lesson }))).status).toBe(404);

    const cls = (await (await (await R.cls()).GET(get(), p({ classId: classA }))).json()) as { closed: string[]; door: string; learners: { hasCard: boolean }[] };
    expect(cls.closed).toEqual([lessonId]);
    expect(cls.door).toBe(door.door);
    expect(cls.learners.every((l) => l.hasCard)).toBe(true);
  });

  it("CSV: BOM, «;», Excel formulas neutralised, no other class's children", async () => {
    as("teach-a");
    await (await R.learners()).POST(json({ names: ["=HYPERLINK(\"http://x\")"] }), p({ classId: classA }));
    const res = await (await R.exportCsv()).GET(get(), p({ classId: classA }));
    expect(res.headers.get("content-type")).toMatch(/text\/csv/);
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes.slice(3));
    const lines = text.trim().split("\r\n");
    expect(lines[0].split(";")[0]).toBe("Класс");
    expect(text).toContain(`'=HYPERLINK(""http://x"")`);
    expect(text).not.toMatch(/;=HYPERLINK/);
    expect(text).not.toContain("Берик");
    expect(text).not.toContain("Чужая");
    const kidRow = lines.find((l) => l.includes("Айдана Тест") && l.includes(";нет;"));
    expect(kidRow).toBeTruthy();
  });

  it("unlock and withdraw", async () => {
    as("teach-a");
    await sql.query(`update primary_login_cards set locked_until = now() + interval '5 minutes' where user_id = $1`, [kidA]);
    expect((await roster.learnersOf(sql, SCHOOL, classA)).find((l) => l.userId === kidA)?.locked).toBe(true);
    expect((await (await R.learner()).POST(json({ action: "unlock" }), p({ classId: classA, userId: kidA }))).status).toBe(200);
    expect((await roster.learnersOf(sql, SCHOOL, classA)).find((l) => l.userId === kidA)?.locked).toBe(false);
    expect((await (await R.learner()).POST(json({ action: "drop tables" }), p({ classId: classA, userId: kidA }))).status).toBe(400);
    expect((await (await R.learner()).DELETE(get(), p({ classId: classA, userId: kidA }))).status).toBe(200);
    expect(await roster.isLearnerInClass(sql, SCHOOL, classA, kidA)).toBe(false);
  });

  it("creates a class with a list; rejects bad input", async () => {
    as("teach-b");
    const { POST } = await R.classes();
    const ok = await POST(json({ name: "4В", grade: 4, names: ["А Б", "В Г"] }));
    expect(ok.status).toBe(201);
    const { classId } = (await ok.json()) as { classId: string };
    expect((await roster.learnersOf(sql, SCHOOL, classId)).length).toBe(2);
    expect((await POST(json({ name: "", grade: 4 }))).status).toBe(400);
    expect((await POST(json({ name: "X", grade: 9 }))).status).toBe(400);
    expect((await POST(json({ name: "X", grade: 2, names: Array.from({ length: 61 }, (_, i) => `n${i}`) }))).status).toBe(400);
  });
});
