/**
 * Data for the LOCAL load test of the primary school (`scripts/primary-load.ts`).
 *
 *   npx tsx scripts/primary-load-seed.ts            # writes .data/load
 *   npx tsx scripts/primary-load-seed.ts --data-dir .data/e2e --school e2e-test --grades 1,2,3,4,5 --students 4
 *                                                   # the browser E2E's data (scripts/primary-e2e.mjs)
 *
 * Four classes of 25 invented learners (grades 2–5) in school `load-test`,
 * each with a QR card, and one teacher per class with a ready session. The
 * fixture the runner reads — card tokens, the teacher's session token, and
 * per grade a lesson with a Scratch task (its reference and one wrong project)
 * and a choice task — goes to .data/load/fixture.json (gitignored with .data).
 *
 * Local only, like the demo seed: refuses DATABASE_URL and NODE_ENV=production,
 * and writes nowhere but under .data/.
 */
import { resolve } from "node:path";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createHash, randomUUID } from "node:crypto";

const require = createRequire(import.meta.url);
const Module = require("node:module") as { _load: (request: string, parent: unknown, isMain: boolean) => unknown };
const load = Module._load;
Module._load = function patched(request: string, parent: unknown, isMain: boolean) {
  if (request === "server-only") return {};
  return load.call(this, request, parent, isMain);
};

export const LOAD_SCHOOL = "load-test";
export const LOAD_DATA_DIR = ".data/load";

type Text = { ru: string; kk: string };

export interface LoadFixture {
  learners: { token: string; grade: number; classId: string; userId: string }[];
  teachers: { session: string; classId: string }[];
  tasks: Record<
    number,
    {
      lessonId: string;
      lessonTitle: Text;
      scratch: string;
      /** 1-based step number of the Scratch task in the lesson header. */
      scratchStep: number;
      reference: string;
      wrong: string;
      choice: string;
      choiceStep: number;
      correct: string;
      options: ({ id: string } & Text)[];
      hint: Text;
    }
  >;
}

async function main() {
  if (process.env.DATABASE_URL || process.env.NODE_ENV === "production") {
    console.error("Refusing to run: the load test uses its own local PGlite directory only.");
    process.exit(1);
  }
  const argv = process.argv.slice(2);
  const arg = (flag: string) => (argv.includes(`--${flag}`) ? argv[argv.indexOf(`--${flag}`) + 1] : undefined);
  const perClass = Number(arg("students")) || 25;
  const dataDir = arg("data-dir") ?? LOAD_DATA_DIR;
  const school = arg("school") ?? LOAD_SCHOOL;
  const grades = (arg("grades") ?? "2,3,4,5").split(",").map(Number) as (1 | 2 | 3 | 4 | 5)[];
  const target = resolve(process.cwd(), dataDir);
  if (!target.startsWith(resolve(process.cwd(), ".data") + "/")) {
    console.error("Refusing: the data directory must be under .data/.");
    process.exit(1);
  }
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });

  const { PgliteExecutor } = await import("../schools/store/pglite-driver");
  const { migrate } = await import("../schools/store/migrate");
  const roster = await import("../schools/primary/roster");
  const { lessonsFor } = await import("../schools/primary/content");
  const { project } = await import("../schools/primary/grader/build-project");

  const sql = await PgliteExecutor.open(dataDir);
  await migrate(sql, { applyLocalBootstrap: true });

  const fixture: LoadFixture = { learners: [], teachers: [], tasks: {} };
  for (const grade of grades) {
    const teacherId = randomUUID();
    await sql.query(
      `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt, must_change_password)
       values ($1, $2, 'teacher', $3, $3, 'x', 'y', false)`,
      [teacherId, school, `load-teacher-${grade}`],
    );
    const session = randomUUID();
    await sql.query(`insert into school_sessions (session_id, token_hash, user_id, expires_at) values ($1, $2, $3, now() + interval '1 day')`, [
      randomUUID(),
      createHash("sha256").update(session).digest("hex"),
      teacherId,
    ]);
    const { classId } = await roster.createPrimaryClass(sql, school, teacherId, `${grade}Н`, grade);
    await roster.addLearners(sql, school, classId, Array.from({ length: perClass }, (_, i) => `Ученик${i + 1} Нагрузка${grade}`));
    const cards = await roster.issueCards(sql, school, classId, teacherId);
    fixture.teachers.push({ session, classId });
    for (const c of cards) fixture.learners.push({ token: c.token, grade, classId, userId: c.userId });

    const lesson = lessonsFor(grade).find((l) => l.tasks.some((t) => t.kind === "scratch" && (t.wrong?.length ?? 0) > 0) && l.tasks.some((t) => t.kind === "choice"))!;
    const s = lesson.tasks.find((t) => t.kind === "scratch" && (t.wrong?.length ?? 0) > 0)!;
    const c = lesson.tasks.find((t) => t.kind === "choice")!;
    if (s.kind !== "scratch" || c.kind !== "choice") throw new Error("unreachable");
    fixture.tasks[grade] = {
      lessonId: lesson.id,
      lessonTitle: { ru: lesson.title.ru, kk: lesson.title.kk ?? lesson.title.ru },
      scratch: s.id,
      scratchStep: lesson.tasks.indexOf(s) + 1,
      reference: JSON.stringify(project(s.reference)),
      wrong: JSON.stringify(project(s.wrong![0].project)),
      choice: c.id,
      choiceStep: lesson.tasks.indexOf(c) + 1,
      correct: c.correct,
      options: c.options.map((o) => ({ id: o.id, ru: o.label.ru, kk: o.label.kk ?? o.label.ru })),
      hint: { ru: c.hint.ru, kk: c.hint.kk ?? c.hint.ru },
    };
  }
  await writeFile(resolve(target, "fixture.json"), JSON.stringify(fixture), { mode: 0o600 });
  await sql.close();
  console.log(`fixture: ${fixture.learners.length} learners, ${fixture.teachers.length} teachers → ${dataDir}/fixture.json`);
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
