import { beforeAll, describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { deflateRawSync } from "node:zlib";

/**
 * The learner's side of the boundary: the Check button and the autosave.
 * A child reaches only their own grade's open lessons, their own saved
 * projects, and writes attempts only as themselves; a teacher's preview
 * writes nothing; Check is rate-limited per child; a zip bomb never reaches
 * the grader.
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
type Task = import("@schools/primary/content/types").PrimaryTask;
let sql: Sql;

const check = () => import("../../src/app/api/primary/check/[taskId]/route");
const autosave = () => import("../../src/app/api/primary/project/[taskId]/route");

const SCHOOL = "check-school";
const OTHER = "check-other";
const tokens: Record<string, string> = {};
const ids: Record<string, string> = {};
let classA = "";
let scratch: Extract<Task, { kind: "scratch" }>;
let choice: Extract<Task, { kind: "choice" }>;
let scratchLesson = "";
let grade5Scratch = "";
let referenceBytes: Uint8Array;

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const p = (taskId: string) => ({ params: Promise.resolve({ taskId }) });
const as = (who: string) => {
  cookieToken = tokens[who] ?? "";
};
const sb3Post = (bytes: Uint8Array) =>
  new Request("http://localhost/x", { method: "POST", headers: { "content-type": "application/x.scratch.sb3" }, body: bytes as unknown as BodyInit });
const answerPost = (answer: unknown) =>
  new Request("http://localhost/x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answer }) });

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

async function teacher(key: string, schoolId: string) {
  const userId = randomUUID();
  await sql.query(
    `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt, must_change_password)
     values ($1, $2, 'teacher', $3, $3, 'x', 'y', false)`,
    [userId, schoolId, key],
  );
  await session(key, userId);
  return userId;
}

const attemptsOf = async (userId: string) =>
  (await sql.query<{ task_id: string; school_id: string; class_id: string }>(`select task_id, school_id, class_id from primary_attempts where user_id = $1`, [userId]))
    .rows;

beforeAll(async () => {
  sql = (await (await import("@schools/store")).getStoreHandle()).sql;
  const roster = await import("@schools/primary/roster");
  const { lessonsFor } = await import("@schools/primary/content");
  const { project } = await import("@schools/primary/grader/build-project");

  const g3 = lessonsFor(3);
  const lesson = g3.find((l) => l.tasks.some((t) => t.kind === "scratch") && l.tasks.some((t) => t.kind === "choice"))!;
  scratchLesson = lesson.id;
  scratch = lesson.tasks.find((t) => t.kind === "scratch") as typeof scratch;
  choice = lesson.tasks.find((t) => t.kind === "choice") as typeof choice;
  grade5Scratch = lessonsFor(5).flatMap((l) => l.tasks).find((t) => t.kind === "scratch")!.id;
  referenceBytes = new TextEncoder().encode(JSON.stringify(project(scratch.reference)));

  const tA = await teacher("teach", SCHOOL);
  const tO = await teacher("teach-other", OTHER);
  classA = (await roster.createPrimaryClass(sql, SCHOOL, tA, "3А", 3)).classId;
  const classO = (await roster.createPrimaryClass(sql, OTHER, tO, "3А", 3)).classId;
  const [a, b] = await roster.addLearners(sql, SCHOOL, classA, ["Айдана Тест", "Берик Тест"]);
  const [c] = await roster.addLearners(sql, OTHER, classO, ["Чужая Школа"]);
  await session("kidA", a.userId);
  await session("kidB", b.userId);
  await session("kidC", c.userId);
}, 60_000);

describe("Check, as a learner", () => {
  it("grades the child's own project and records the attempt as that child, in that class, nobody else", async () => {
    as("kidA");
    const res = await (await check()).POST(sb3Post(referenceBytes), p(scratch.id));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ passed: true, recorded: true });
    expect(await attemptsOf(ids.kidA)).toEqual([{ task_id: scratch.id, school_id: SCHOOL, class_id: classA }]);
    expect(await attemptsOf(ids.kidB)).toEqual([]);
    expect(await attemptsOf(ids.kidC)).toEqual([]);
  }, 30_000);

  it("is 404 for another grade's task and for a lesson the teacher closed", async () => {
    as("kidA");
    expect((await (await check()).POST(sb3Post(referenceBytes), p(grade5Scratch))).status).toBe(404);
    const { setLessonState } = await import("@schools/primary/store");
    await setLessonState(sql, SCHOOL, classA, scratchLesson, false, ids.teach);
    expect((await (await check()).POST(sb3Post(referenceBytes), p(scratch.id))).status).toBe(404);
    // Another school's class with the same id is untouched by that teacher's choice.
    as("kidC");
    expect((await (await check()).POST(answerPost(choice.correct), p(choice.id))).status).toBe(200);
    await setLessonState(sql, SCHOOL, classA, scratchLesson, true, ids.teach);
  }, 30_000);

  it("never sends a zip bomb to the grader, and records nothing for it", async () => {
    as("kidB");
    const body = deflateRawSync(new Uint8Array(60 * 1024 * 1024));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(60 * 1024 * 1024, 22);
    local.writeUInt16LE(12, 26);
    const name = Buffer.from("project.json");
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(60 * 1024 * 1024, 24);
    central.writeUInt16LE(12, 28);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(1, 8);
    end.writeUInt16LE(1, 10);
    end.writeUInt32LE(46 + 12, 12);
    end.writeUInt32LE(30 + 12 + body.length, 16);
    const bomb = new Uint8Array(Buffer.concat([local, name, body, central, name, end]));
    const res = await (await check()).POST(sb3Post(bomb), p(scratch.id));
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "unreadable_project", reason: "too_big" });
    expect(await attemptsOf(ids.kidB)).toEqual([]);
  });

  it("lets a child check ten times in a row, then asks them to slow down, per child", async () => {
    as("kidB");
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await (await check()).POST(answerPost(choice.correct), p(choice.id))).status);
    // One token went to the zip-bomb check above.
    expect(statuses.slice(0, 9).every((s) => s === 200)).toBe(true);
    const last = await (await check()).POST(answerPost(choice.correct), p(choice.id));
    expect(last.status).toBe(429);
    expect(Number(last.headers.get("retry-after"))).toBeGreaterThan(0);
    // Another child in the same class is not slowed down by it.
    as("kidA");
    expect((await (await check()).POST(answerPost(choice.correct), p(choice.id))).status).toBe(200);
  }, 30_000);
});

describe("Check, when the grader cannot finish", () => {
  it("a project that crashes the grader twice in a row is turned away before it reaches the grader a third time", async () => {
    const { join, project, repeat, setVar, sprite, variable, whenFlag } = await import("@schools/primary/grader/build-project");
    const hog = new TextEncoder().encode(
      JSON.stringify(
        project({
          variables: { s: "" },
          sprites: [sprite("Кот", {}, [[whenFlag(), setVar("s", "xxxxxxxxxx"), repeat(40, [setVar("s", join(variable("s"), variable("s")))])]])],
        }),
      ),
    );
    as("kidC");
    const first = await (await check()).POST(sb3Post(hog), p(scratch.id));
    const second = await (await check()).POST(sb3Post(hog), p(scratch.id));
    expect([first.status, second.status]).toEqual([503, 503]);
    expect(await attemptsOf(ids.kidC)).toHaveLength(1); // only the choice answer from earlier: a crash is not an attempt
    const third = await (await check()).POST(sb3Post(referenceBytes), p(scratch.id));
    expect(third.status).toBe(429);
    // Answer tasks do not touch the grader and are not held back by it.
    expect((await (await check()).POST(answerPost(choice.correct), p(choice.id))).status).toBe(200);
  }, 60_000);
});

describe("Check, as a teacher previewing", () => {
  it("answers but records nothing, in nobody's name", async () => {
    as("teach");
    const before = (await sql.query<{ n: number }>(`select count(*)::int as n from primary_attempts`)).rows[0].n;
    const res = await (await check()).POST(sb3Post(referenceBytes), p(grade5Scratch));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ recorded: false });
    expect((await sql.query<{ n: number }>(`select count(*)::int as n from primary_attempts`)).rows[0].n).toBe(before);
  }, 30_000);
});

describe("autosave", () => {
  it("one child's saved project is invisible to a classmate and to another school", async () => {
    const mod = await autosave();
    const GET = async (r: Request, a: ReturnType<typeof p>) => (await mod.GET(r, a))!;
    const PUT = async (r: Request, a: ReturnType<typeof p>) => (await mod.PUT(r, a))!;
    as("kidA");
    const put = new Request("http://localhost/x", { method: "PUT", body: referenceBytes as unknown as BodyInit });
    expect((await PUT(put, p(scratch.id))).status).toBe(204);
    const mine = await GET(new Request("http://localhost/x"), p(scratch.id));
    expect(mine.status).toBe(200);
    expect(new Uint8Array(await mine.arrayBuffer())).toEqual(referenceBytes);
    as("kidB");
    expect((await GET(new Request("http://localhost/x"), p(scratch.id))).status).toBe(204);
    as("kidC");
    expect((await GET(new Request("http://localhost/x"), p(scratch.id))).status).toBe(204);
  });

  it("is 404 for another grade's task, and a teacher's preview neither reads nor writes a slot", async () => {
    const mod = await autosave();
    const GET = async (r: Request, a: ReturnType<typeof p>) => (await mod.GET(r, a))!;
    const PUT = async (r: Request, a: ReturnType<typeof p>) => (await mod.PUT(r, a))!;
    as("kidA");
    expect((await GET(new Request("http://localhost/x"), p(grade5Scratch))).status).toBe(404);
    expect((await PUT(new Request("http://localhost/x", { method: "PUT", body: referenceBytes as unknown as BodyInit }), p(grade5Scratch))).status).toBe(404);
    as("teach");
    expect((await PUT(new Request("http://localhost/x", { method: "PUT", body: new Uint8Array([1, 2, 3]) as unknown as BodyInit }), p(scratch.id))).status).toBe(204);
    expect((await GET(new Request("http://localhost/x"), p(scratch.id))).status).toBe(204);
    const rows = await sql.query<{ n: number }>(`select count(*)::int as n from primary_projects where user_id = $1`, [ids.teach]);
    expect(rows.rows[0].n).toBe(0);
  });
});
