import "server-only";
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "@schools/auth/password";
import type { SqlExecutor } from "@schools/store/sql";
import type { Grade } from "./content/types";

/**
 * Primary classes, learners and their sign-in cards (migration 0028).
 *
 * Everything here is called by a route that has already established who is
 * asking (`requireClassAccess` for the teacher's side). Functions that take a
 * class take its school too and filter by both: a class id is unique only
 * within a school.
 */

import { PICTURES, PICTURE_CODE_LENGTH } from "./pictures";

export { PICTURES, PICTURE_CODE_LENGTH };
/** Wrong picture codes in a row before the card stops accepting them for a while. */
export const MAX_PICTURE_TRIES = 5;
export const PICTURE_LOCK_MINUTES = 5;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const codeString = (pictures: readonly number[]) => pictures.join("-");

export function isPictureCode(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === PICTURE_CODE_LENGTH &&
    value.every((n) => Number.isInteger(n) && n >= 0 && n < PICTURES.length)
  );
}

/* ---------------------------------------------------------------- classes */

export interface PrimaryClassSummary {
  classId: string;
  name: string;
  grade: Grade;
  learners: number;
}

/** Classes this teacher teaches that are primary classes. */
export async function primaryClassesOf(sql: SqlExecutor, schoolId: string, teacherId: string): Promise<PrimaryClassSummary[]> {
  const r = await sql.query<{ class_id: string; name: string; grade: number; learners: number }>(
    `select c.class_id, c.name, g.grade,
            (select count(*)::int from class_enrolments e
               join school_accounts a on a.user_id = e.user_id and a.role = 'student'
              where e.school_id = c.school_id and e.class_id = c.class_id and e.withdrawn_at is null) as learners
       from school_classes c
       join class_teachers t on t.school_id = c.school_id and t.class_id = c.class_id and t.user_id = $2
       join primary_class_grades g on g.school_id = c.school_id and g.class_id = c.class_id
      where c.school_id = $1 and c.archived_at is null
      order by g.grade, c.name`,
    [schoolId, teacherId],
  );
  return r.rows.map((x) => ({ classId: x.class_id, name: x.name, grade: x.grade as Grade, learners: x.learners }));
}

/** A new primary class taught by `teacherId`. The id is derived from the name and made unique. */
export async function createPrimaryClass(
  sql: SqlExecutor,
  schoolId: string,
  teacherId: string,
  name: string,
  grade: Grade,
): Promise<{ classId: string }> {
  const translit: Record<string, string> = { а: "a", ә: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", қ: "q", л: "l", м: "m", н: "n", ң: "n", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ұ: "u", ү: "u", ф: "f", х: "h", һ: "h", ц: "c", ч: "ch", ш: "sh", щ: "sh", ы: "y", і: "i", э: "e", ю: "yu", я: "ya" };
  const base =
    name
      .toLowerCase()
      .split("")
      .map((ch) => translit[ch] ?? ch)
      .join("")
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 24) || "class";
  let classId = base;
  for (let n = 2; ; n++) {
    const taken = await sql.query(`select 1 from school_classes where school_id = $1 and class_id = $2`, [schoolId, classId]);
    if (taken.rows.length === 0) break;
    classId = `${base}-${n}`;
  }
  await sql.tx(async (t) => {
    await t.query(`insert into school_classes (school_id, class_id, name) values ($1, $2, $3)`, [schoolId, classId, name]);
    await t.query(`insert into class_teachers (school_id, class_id, user_id) values ($1, $2, $3)`, [schoolId, classId, teacherId]);
    await t.query(`insert into primary_class_grades (school_id, class_id, grade) values ($1, $2, $3)`, [schoolId, classId, grade]);
  });
  return { classId };
}

/* --------------------------------------------------------------- learners */

export interface LearnerRow {
  userId: string;
  displayName: string;
  username: string;
  hasCard: boolean;
  cardIssuedAt: string | null;
  locked: boolean;
}

export async function learnersOf(sql: SqlExecutor, schoolId: string, classId: string): Promise<LearnerRow[]> {
  const r = await sql.query<{ user_id: string; display_name: string; username: string; issued_at: string | null; locked_until: string | null }>(
    `select a.user_id, a.display_name, a.username, k.issued_at, k.locked_until
       from class_enrolments e
       join school_accounts a on a.user_id = e.user_id and a.role = 'student' and a.disabled_at is null
       left join primary_login_cards k on k.user_id = a.user_id
      where e.school_id = $1 and e.class_id = $2 and e.withdrawn_at is null
      order by a.display_name`,
    [schoolId, classId],
  );
  const now = Date.now();
  return r.rows.map((x) => ({
    userId: x.user_id,
    displayName: x.display_name,
    username: x.username,
    hasCard: x.issued_at !== null,
    cardIssuedAt: x.issued_at ? new Date(x.issued_at).toISOString() : null,
    locked: x.locked_until !== null && new Date(x.locked_until).getTime() > now,
  }));
}

/**
 * Accounts for these names, enrolled in the class. Each gets a long random
 * password nobody is told: primary learners sign in with their card, and an
 * account without a usable password cannot be signed into by guessing one.
 */
export async function addLearners(sql: SqlExecutor, schoolId: string, classId: string, names: string[]): Promise<{ userId: string; displayName: string }[]> {
  const slug = classId.toLowerCase().replace(/[^a-z0-9]+/g, "") || "class";
  const used = await sql.query<{ username: string }>(
    `select lower(username) as username from school_accounts where school_id = $1 and lower(username) like $2`,
    [schoolId, `${slug}-%`],
  );
  const taken = new Set(used.rows.map((x) => x.username));
  let n = 1;
  const created: { userId: string; displayName: string }[] = [];
  for (const raw of names) {
    const displayName = raw.trim().replace(/\s+/g, " ").slice(0, 128);
    if (!displayName) continue;
    while (taken.has(`${slug}-${String(n).padStart(2, "0")}`)) n++;
    const username = `${slug}-${String(n).padStart(2, "0")}`;
    taken.add(username);
    const stored = await hashPassword(randomBytes(24).toString("base64url"));
    const userId = randomUUID();
    await sql.tx(async (t) => {
      await t.query(
        `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt, must_change_password)
         values ($1, $2, 'student', $3, $4, $5, $6, false)`,
        [userId, schoolId, username, displayName, stored.hash, stored.salt],
      );
      await t.query(`insert into class_enrolments (school_id, class_id, user_id) values ($1, $2, $3)`, [schoolId, classId, userId]);
    });
    created.push({ userId, displayName });
  }
  return created;
}

/** Takes the learner out of the class and cancels their card. Their work stays. */
export async function withdrawLearner(sql: SqlExecutor, schoolId: string, classId: string, userId: string): Promise<boolean> {
  const r = await sql.query(
    `update class_enrolments set withdrawn_at = now()
      where school_id = $1 and class_id = $2 and user_id = $3 and withdrawn_at is null
      returning user_id`,
    [schoolId, classId, userId],
  );
  if (r.rows.length === 0) return false;
  await sql.query(`delete from primary_login_cards where user_id = $1`, [userId]);
  return true;
}

/** Is this learner currently in this class? Every per-learner teacher route asks. */
export async function isLearnerInClass(sql: SqlExecutor, schoolId: string, classId: string, userId: string): Promise<boolean> {
  const r = await sql.query(
    `select 1 from class_enrolments e join school_accounts a on a.user_id = e.user_id and a.role = 'student'
      where e.school_id = $1 and e.class_id = $2 and e.user_id = $3 and e.withdrawn_at is null`,
    [schoolId, classId, userId],
  );
  return r.rows.length > 0;
}

/* ------------------------------------------------------------------ cards */

export interface IssuedCard {
  userId: string;
  displayName: string;
  /** Goes into the QR code. Shown once, when printed; only its hash is kept. */
  token: string;
  pictures: number[];
}

/**
 * New cards for these learners of the class (all of them when `userIds` is
 * absent). Re-issuing replaces the old card: the old QR and picture code stop
 * working at once. That is also how access is recovered.
 */
export async function issueCards(
  sql: SqlExecutor,
  schoolId: string,
  classId: string,
  by: string,
  userIds?: string[],
): Promise<IssuedCard[]> {
  const learners = (await learnersOf(sql, schoolId, classId)).filter((l) => !userIds || userIds.includes(l.userId));
  const cards: IssuedCard[] = [];
  for (const l of learners) {
    const token = randomBytes(32).toString("base64url");
    const pictures = Array.from({ length: PICTURE_CODE_LENGTH }, () => randomInt(PICTURES.length));
    const stored = await hashPassword(codeString(pictures));
    await sql.query(
      `insert into primary_login_cards (user_id, token_hash, picture_hash, picture_salt, issued_by)
       values ($1, $2, $3, $4, $5)
       on conflict (user_id) do update set token_hash = excluded.token_hash, picture_hash = excluded.picture_hash,
         picture_salt = excluded.picture_salt, issued_at = now(), issued_by = excluded.issued_by,
         failed_tries = 0, locked_until = null`,
      [l.userId, sha256(token), stored.hash, stored.salt, by],
    );
    cards.push({ userId: l.userId, displayName: l.displayName, token, pictures });
  }
  return cards;
}

/** The learner a QR token belongs to, if it is a live card of an active, enrolled learner. */
export async function learnerForCard(sql: SqlExecutor, token: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const r = await sql.query<{ user_id: string }>(
    `select k.user_id
       from primary_login_cards k
       join school_accounts a on a.user_id = k.user_id and a.disabled_at is null and a.role = 'student'
      where k.token_hash = $1
        and exists (select 1 from class_enrolments e where e.user_id = k.user_id and e.withdrawn_at is null)`,
    [sha256(token)],
  );
  return r.rows[0]?.user_id ?? null;
}

/* ------------------------------------------------------------- class door */

export async function doorOf(sql: SqlExecutor, schoolId: string, classId: string): Promise<string | null> {
  const r = await sql.query<{ door: string }>(`select door from primary_class_doors where school_id = $1 and class_id = $2`, [schoolId, classId]);
  return r.rows[0]?.door ?? null;
}

/** Opens the class door, or gives it a new address (the old link stops working). */
export async function openDoor(sql: SqlExecutor, schoolId: string, classId: string, by: string): Promise<string> {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const door = Array.from({ length: 16 }, () => alphabet[randomInt(alphabet.length)]).join("");
  await sql.query(
    `insert into primary_class_doors (school_id, class_id, door, created_by) values ($1, $2, $3, $4)
     on conflict (school_id, class_id) do update set door = excluded.door, created_at = now(), created_by = excluded.created_by`,
    [schoolId, classId, door, by],
  );
  return door;
}

export async function closeDoor(sql: SqlExecutor, schoolId: string, classId: string) {
  await sql.query(`delete from primary_class_doors where school_id = $1 and class_id = $2`, [schoolId, classId]);
}

export interface DoorView {
  schoolId: string;
  classId: string;
  className: string;
  grade: Grade;
  /** First names only, of learners who have a card. */
  learners: { userId: string; name: string }[];
}

export async function doorView(sql: SqlExecutor, door: string): Promise<DoorView | null> {
  if (!/^[a-z0-9]{12,32}$/.test(door)) return null;
  const c = await sql.query<{ school_id: string; class_id: string; name: string; grade: number }>(
    `select d.school_id, d.class_id, c.name, g.grade
       from primary_class_doors d
       join school_classes c on c.school_id = d.school_id and c.class_id = d.class_id and c.archived_at is null
       join primary_class_grades g on g.school_id = d.school_id and g.class_id = d.class_id
      where d.door = $1`,
    [door],
  );
  const cls = c.rows[0];
  if (!cls) return null;
  const learners = (await learnersOf(sql, cls.school_id, cls.class_id)).filter((l) => l.hasCard);
  return {
    schoolId: cls.school_id,
    classId: cls.class_id,
    className: cls.name,
    grade: cls.grade as Grade,
    learners: learners.map((l) => ({ userId: l.userId, name: firstName(l.displayName) })),
  };
}

/** "Иванов Алихан" and "Алихан Иванов" both show as one word; the teacher's list decides the order. */
function firstName(displayName: string): string {
  const parts = displayName.split(" ");
  return parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0];
}

export type PictureResult = { ok: true; userId: string } | { ok: false; reason: "wrong" | "locked"; retryAfterSeconds?: number };

/** A picture code typed at a class door. Only learners of that class, only with a live card. */
export async function signInWithPictures(sql: SqlExecutor, door: string, userId: string, pictures: number[]): Promise<PictureResult> {
  const view = await doorView(sql, door);
  if (!view || !view.learners.some((l) => l.userId === userId)) return { ok: false, reason: "wrong" };
  const r = await sql.query<{ picture_hash: string; picture_salt: string; failed_tries: number; locked_until: string | null }>(
    `select picture_hash, picture_salt, failed_tries, locked_until from primary_login_cards where user_id = $1`,
    [userId],
  );
  const card = r.rows[0];
  if (!card) return { ok: false, reason: "wrong" };
  const lockedFor = card.locked_until ? Math.ceil((new Date(card.locked_until).getTime() - Date.now()) / 1000) : 0;
  if (lockedFor > 0) return { ok: false, reason: "locked", retryAfterSeconds: lockedFor };

  const right = await verifyPassword(codeString(pictures), { hash: card.picture_hash, salt: card.picture_salt });
  if (right) {
    await sql.query(`update primary_login_cards set failed_tries = 0, locked_until = null where user_id = $1`, [userId]);
    return { ok: true, userId };
  }
  const tries = card.failed_tries + 1;
  if (tries >= MAX_PICTURE_TRIES) {
    await sql.query(
      `update primary_login_cards set failed_tries = 0, locked_until = now() + make_interval(mins => $2) where user_id = $1`,
      [userId, PICTURE_LOCK_MINUTES],
    );
    return { ok: false, reason: "locked", retryAfterSeconds: PICTURE_LOCK_MINUTES * 60 };
  }
  await sql.query(`update primary_login_cards set failed_tries = $2 where user_id = $1`, [userId, tries]);
  return { ok: false, reason: "wrong" };
}
