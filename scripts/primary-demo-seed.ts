/**
 * The principal's demo: «International Steppe School (демо)», classes 1А–5А,
 * invented children, their attempts and Scratch projects — in its OWN local
 * database, never the development one and never a school's.
 *
 *   npm run demo:seed            # writes .data/demo (stop the demo server first)
 *   npm run demo:dev             # serves it on http://localhost:3211
 *
 * Everyone here is fictional. Names are common Kazakh and Russian first names
 * with invented surnames; nothing is copied from a real roster.
 *
 * Accounts:
 *   director  — role admin of the demo school: every class, every preview.
 *   teacher   — the primary IT teacher, teaches 1А–5А.
 * Their password is printed once (or set with --password); the database holds
 * only scrypt hashes. Cards and class doors are printed too and written to
 * .data/demo/ACCESS.txt (gitignored), so the demo can be run without the
 * terminal.
 *
 * Refuses DATABASE_URL and NODE_ENV=production outright: a script that writes
 * invented learner histories must never point at a school.
 */
import { resolve } from "node:path";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";

/* `server-only` is a build-time guard; a terminal script has no client bundle. Same shim as seed-teacher-demo.ts. */
const require = createRequire(import.meta.url);
const Module = require("node:module") as { _load: (request: string, parent: unknown, isMain: boolean) => unknown };
const load = Module._load;
Module._load = function patched(request: string, parent: unknown, isMain: boolean) {
  if (request === "server-only") return {};
  return load.call(this, request, parent, isMain);
};

export const DEMO_SCHOOL = "steppe-demo";
export const DEMO_SCHOOL_NAME = "International Steppe School (демо)";
export const DEMO_DATA_DIR = ".data/demo";
export const DEMO_PORT = 3211;

const FIRST = [
  "Алихан", "Аружан", "Нурсултан", "Айша", "Тимур", "Дана", "Ерасыл", "Амина", "Арсен", "Мадина",
  "Даниял", "Сафия", "Ислам", "Камила", "Санжар", "Медина", "Адиль", "Томирис", "Максим", "Алиса",
  "Рустам", "Жасмин", "Бекзат", "Ясмина", "Артём", "Аяла", "Нурислам", "Айлин", "Мирас", "Ева",
];
const LAST = ["Степнов", "Ақжол", "Жайлау", "Орманов", "Көкжиек", "Белтау", "Самал", "Таңжар", "Айдын", "Бірлік", "Шуақ", "Сарыарқа"];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

async function main() {
  if (process.env.DATABASE_URL) {
    console.error("Refusing to run: DATABASE_URL is set. The demo lives in its own local PGlite directory only.");
    process.exit(1);
  }
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run with NODE_ENV=production.");
    process.exit(1);
  }
  const argv = process.argv.slice(2);
  const arg = (flag: string) => {
    const i = argv.indexOf(`--${flag}`);
    return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : undefined;
  };
  const dataDir = arg("data-dir") ?? DEMO_DATA_DIR;
  const perClass = Number(arg("students") ?? 14);
  const baseUrl = arg("base-url") ?? `http://localhost:${DEMO_PORT}`;

  const target = resolve(process.cwd(), dataDir);
  if (!target.includes(`${resolve(process.cwd(), ".data")}`)) {
    console.error("Refusing to run: the demo data directory must be under .data/.");
    process.exit(1);
  }
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });

  const { PgliteExecutor } = await import("../schools/store/pglite-driver");
  const { migrate } = await import("../schools/store/migrate");
  const { hashPassword, generateInitialPassword } = await import("../schools/auth/password");
  const roster = await import("../schools/primary/roster");
  const { seedDemoActivity } = await import("./primary-demo-activity");

  const sql = await PgliteExecutor.open(dataDir);
  await migrate(sql, { applyLocalBootstrap: true });

  const password = arg("password") ?? generateInitialPassword();
  const stored = await hashPassword(password);
  const account = async (role: "admin" | "teacher", username: string, displayName: string) => {
    const userId = randomUUID();
    await sql.query(
      `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt, must_change_password)
       values ($1, $2, $3, $4, $5, $6, $7, false)`,
      [userId, DEMO_SCHOOL, role, username, displayName, stored.hash, stored.salt],
    );
    return userId;
  };
  const director = await account("admin", "director", "Директор (демо)");
  const teacher = await account("teacher", "teacher", "Учитель информатики (демо)");

  const random = rng(20270111);
  const lines: string[] = [
    `${DEMO_SCHOOL_NAME} — вымышленные данные, только локально`,
    `Адрес: ${baseUrl}`,
    `Вход директора: ${baseUrl}/login  логин director  пароль ${password}`,
    `Вход учителя:   ${baseUrl}/login  логин teacher   пароль ${password}`,
    "",
  ];
  const classes: { classId: string; grade: 1 | 2 | 3 | 4 | 5; learners: string[] }[] = [];

  for (const grade of [1, 2, 3, 4, 5] as const) {
    const { classId } = await roster.createPrimaryClass(sql, DEMO_SCHOOL, teacher, `${grade}А`, grade);
    const names = Array.from({ length: perClass }, (_, i) => `${FIRST[(grade * 7 + i) % FIRST.length]} ${LAST[Math.floor(random() * LAST.length)]}`);
    const created = await roster.addLearners(sql, DEMO_SCHOOL, classId, names);
    const cards = await roster.issueCards(sql, DEMO_SCHOOL, classId, teacher);
    const door = await roster.openDoor(sql, DEMO_SCHOOL, classId, teacher);
    classes.push({ classId, grade, learners: created.map((c) => c.userId) });

    lines.push(`${grade}А  дверь класса: ${baseUrl}/class/${door}`);
    for (const c of cards.slice(0, 3)) {
      const code = c.pictures.map((n) => roster.PICTURES[n]).join(" ");
      lines.push(`    ${c.displayName.padEnd(22)} карточка: ${baseUrl}/card#${c.token}   картинки: ${code}`);
    }
    lines.push(`    (остальные карточки печатаются из кабинета учителя — перевыпуск)`);
  }

  const activity = await seedDemoActivity(sql, DEMO_SCHOOL, classes, teacher, random);
  lines.push("", `Попыток: ${activity.attempts}, проектов: ${activity.projects}`);

  await writeFile(resolve(target, "ACCESS.txt"), lines.join("\n") + "\n", { mode: 0o600 });
  await sql.close();
  console.log(lines.join("\n"));
  console.log(`\nЗаписано в ${dataDir}/ACCESS.txt. Директор: ${director.slice(0, 8)}…`);
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
