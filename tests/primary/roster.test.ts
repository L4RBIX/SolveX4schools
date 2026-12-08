import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PgliteExecutor } from "@schools/store/pglite-driver";
import { migrate } from "@schools/store/migrate";
import { hashPassword, verifyPassword } from "@schools/auth/password";
import {
  MAX_PICTURE_TRIES,
  PICTURES,
  addLearners,
  closeDoor,
  createPrimaryClass,
  doorOf,
  doorView,
  isLearnerInClass,
  isPictureCode,
  issueCards,
  learnerForCard,
  learnersOf,
  openDoor,
  primaryClassesOf,
  signInWithPictures,
  withdrawLearner,
} from "@schools/primary/roster";

/**
 * Classes, learners and sign-in cards for primary (migration 0028).
 *
 * The boundaries that matter: a card belongs to one child and stops working
 * the moment it is re-issued; a picture code works only behind its own class's
 * door and locks after a few wrong tries; nothing crosses from one school or
 * class into another.
 */

let sql: PgliteExecutor;
const SCHOOL = "roster-school";
const OTHER = "other-school";
let teacher = "";
let otherTeacher = "";

async function account(schoolId: string, role: "teacher" | "student", username: string) {
  const userId = randomUUID();
  const p = await hashPassword("x".repeat(12));
  await sql.query(
    `insert into school_accounts (user_id, school_id, role, username, display_name, password_hash, password_salt)
     values ($1, $2, $3, $4, $4, $5, $6)`,
    [userId, schoolId, role, username, p.hash, p.salt],
  );
  return userId;
}

/** A code that is not the card's: same length, at least one picture different. */
const wrongCode = (right: number[]) => right.map((n, i) => (i === 0 ? (n + 1) % PICTURES.length : n));

beforeAll(async () => {
  sql = await PgliteExecutor.open("memory://");
  await migrate(sql, { applyLocalBootstrap: true });
  teacher = await account(SCHOOL, "teacher", "teacher-1");
  otherTeacher = await account(OTHER, "teacher", "teacher-2");
}, 60_000);

afterAll(async () => {
  await sql?.close?.();
});

describe("classes", () => {
  it("creates a primary class with a transliterated id, unique within the school", async () => {
    const a = await createPrimaryClass(sql, SCHOOL, teacher, "1 «Ә» сынып", 1);
    const b = await createPrimaryClass(sql, SCHOOL, teacher, "1 «Ә» сынып", 1);
    expect(a.classId).toMatch(/^[a-z0-9]+$/);
    expect(b.classId).toBe(`${a.classId}-2`);
    const mine = await primaryClassesOf(sql, SCHOOL, teacher);
    expect(mine.map((c) => c.classId)).toEqual(expect.arrayContaining([a.classId, b.classId]));
    expect(mine.every((c) => c.grade === 1 && c.learners === 0)).toBe(true);
  });

  it("the same class id in another school is another class; teachers see only their own", async () => {
    const here = await createPrimaryClass(sql, SCHOOL, teacher, "2Б", 2);
    const there = await createPrimaryClass(sql, OTHER, otherTeacher, "2Б", 2);
    expect(there.classId).toBe(here.classId);
    expect((await primaryClassesOf(sql, OTHER, otherTeacher)).map((c) => c.classId)).toEqual([there.classId]);
    expect(await primaryClassesOf(sql, OTHER, teacher)).toEqual([]);
    expect((await primaryClassesOf(sql, SCHOOL, otherTeacher))).toEqual([]);
  });
});

describe("learners and cards", () => {
  let classId = "";
  let otherClassId = "";

  beforeAll(async () => {
    classId = (await createPrimaryClass(sql, SCHOOL, teacher, "3А", 3)).classId;
    otherClassId = (await createPrimaryClass(sql, SCHOOL, teacher, "3Б", 3)).classId;
  });

  it("adds learners from a list of names, skipping blanks, with an unusable password", async () => {
    const created = await addLearners(sql, SCHOOL, classId, ["Алихан Серіков", "  ", "Мария   Ким", "Дана"]);
    expect(created.map((c) => c.displayName)).toEqual(["Алихан Серіков", "Мария Ким", "Дана"]);
    const rows = await learnersOf(sql, SCHOOL, classId);
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => !r.hasCard && !r.locked)).toBe(true);
    expect(new Set(rows.map((r) => r.username)).size).toBe(3);

    const acc = await sql.query<{ must_change_password: boolean; password_hash: string; password_salt: string; role: string }>(
      `select must_change_password, password_hash, password_salt, role from school_accounts where user_id = $1`,
      [created[0].userId],
    );
    expect(acc.rows[0]).toMatchObject({ must_change_password: false, role: "student" });
    // Nobody knows the password; the obvious guesses fail.
    for (const guess of ["", "123456", rows[0].username, "Алихан Серіков"]) {
      expect(await verifyPassword(guess, { hash: acc.rows[0].password_hash, salt: acc.rows[0].password_salt })).toBe(false);
    }
  });

  it("adding more later does not collide with existing usernames", async () => {
    await addLearners(sql, SCHOOL, classId, ["Ерлан"]);
    const rows = await learnersOf(sql, SCHOOL, classId);
    expect(rows).toHaveLength(4);
    expect(new Set(rows.map((r) => r.username)).size).toBe(4);
  });

  it("issues a card per learner; the token signs in exactly that learner and only its hash is stored", async () => {
    const cards = await issueCards(sql, SCHOOL, classId, teacher);
    expect(cards).toHaveLength(4);
    for (const c of cards) {
      expect(c.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(isPictureCode(c.pictures)).toBe(true);
      expect(await learnerForCard(sql, c.token)).toBe(c.userId);
    }
    const stored = await sql.query<{ token_hash: string }>(`select token_hash from primary_login_cards`);
    const all = stored.rows.map((r) => r.token_hash);
    for (const c of cards) expect(all).not.toContain(c.token);
    expect((await learnersOf(sql, SCHOOL, classId)).every((r) => r.hasCard)).toBe(true);
  });

  it("re-issuing one card kills the old one and leaves the others working", async () => {
    const before = await issueCards(sql, SCHOOL, classId, teacher);
    const [first, second] = before;
    const [again] = await issueCards(sql, SCHOOL, classId, teacher, [first.userId]);
    expect(again.userId).toBe(first.userId);
    expect(again.token).not.toBe(first.token);
    expect(await learnerForCard(sql, first.token)).toBeNull();
    expect(await learnerForCard(sql, again.token)).toBe(first.userId);
    expect(await learnerForCard(sql, second.token)).toBe(second.userId);
  });

  it("re-issuing ignores ids of learners from another class", async () => {
    const [stranger] = await addLearners(sql, SCHOOL, otherClassId, ["Чужой"]);
    const out = await issueCards(sql, SCHOOL, classId, teacher, [stranger.userId]);
    expect(out).toEqual([]);
    expect(await isLearnerInClass(sql, SCHOOL, classId, stranger.userId)).toBe(false);
    expect(await isLearnerInClass(sql, SCHOOL, otherClassId, stranger.userId)).toBe(true);
    expect(await isLearnerInClass(sql, OTHER, otherClassId, stranger.userId)).toBe(false);
  });

  it("rejects malformed and unknown tokens without touching the database shape", async () => {
    for (const t of ["", "short", "x".repeat(43), "'; drop table primary_login_cards; --".padEnd(43, "a"), "a".repeat(200)]) {
      expect(await learnerForCard(sql, t)).toBeNull();
    }
  });

  it("a withdrawn learner's card stops working; a disabled account's card too", async () => {
    const cards = await issueCards(sql, SCHOOL, classId, teacher);
    const [a, b] = cards;
    expect(await withdrawLearner(sql, SCHOOL, classId, a.userId)).toBe(true);
    expect(await withdrawLearner(sql, SCHOOL, classId, a.userId)).toBe(false);
    expect(await learnerForCard(sql, a.token)).toBeNull();
    expect((await learnersOf(sql, SCHOOL, classId)).some((r) => r.userId === a.userId)).toBe(false);

    await sql.query(`update school_accounts set disabled_at = now() where user_id = $1`, [b.userId]);
    expect(await learnerForCard(sql, b.token)).toBeNull();
    await sql.query(`update school_accounts set disabled_at = null where user_id = $1`, [b.userId]);
    expect(await learnerForCard(sql, b.token)).toBe(b.userId);
  });

  it("a teacher's card-like token never signs a teacher in", async () => {
    const token = "T".repeat(43);
    const { createHash } = await import("node:crypto");
    const p = await hashPassword("0-0-0");
    await sql.query(
      `insert into primary_login_cards (user_id, token_hash, picture_hash, picture_salt) values ($1, $2, $3, $4)`,
      [teacher, createHash("sha256").update(token).digest("hex"), p.hash, p.salt],
    );
    expect(await learnerForCard(sql, token)).toBeNull();
    await sql.query(`delete from primary_login_cards where user_id = $1`, [teacher]);
  });
});

describe("class door and picture codes", () => {
  let classId = "";
  let otherClassId = "";
  let door = "";
  let cards: Awaited<ReturnType<typeof issueCards>> = [];

  beforeAll(async () => {
    classId = (await createPrimaryClass(sql, SCHOOL, teacher, "1В", 1)).classId;
    otherClassId = (await createPrimaryClass(sql, SCHOOL, teacher, "1Г", 1)).classId;
    await addLearners(sql, SCHOOL, classId, ["Айгерім Нұрланқызы", "Тимур", "Без Карты"]);
    await addLearners(sql, SCHOOL, otherClassId, ["Соседка"]);
    const learners = await learnersOf(sql, SCHOOL, classId);
    cards = await issueCards(sql, SCHOOL, classId, teacher, learners.filter((l) => l.displayName !== "Без Карты").map((l) => l.userId));
    await issueCards(sql, SCHOOL, otherClassId, teacher);
  });

  it("has no door until the teacher opens one; the door shows first names of carded learners only", async () => {
    expect(await doorOf(sql, SCHOOL, classId)).toBeNull();
    door = await openDoor(sql, SCHOOL, classId, teacher);
    expect(door).toMatch(/^[a-z0-9]{16}$/);
    expect(await doorOf(sql, SCHOOL, classId)).toBe(door);
    const view = await doorView(sql, door);
    expect(view).toMatchObject({ schoolId: SCHOOL, classId, grade: 1 });
    const names = view!.learners.map((l) => l.name).sort();
    expect(names).toEqual(["Айгерім Н.", "Тимур"]);
    // No surname, no username, nothing else.
    expect(JSON.stringify(view)).not.toContain("Нұрланқызы");
    expect(JSON.stringify(view)).not.toContain("Без");
  });

  it("the right picture code at the right door signs in", async () => {
    const c = cards[0];
    expect(await signInWithPictures(sql, door, c.userId, c.pictures)).toEqual({ ok: true, userId: c.userId });
  });

  it("a learner from another class cannot use this door, even with their own right code", async () => {
    const [neighbour] = await issueCards(sql, SCHOOL, otherClassId, teacher);
    expect(await signInWithPictures(sql, door, neighbour.userId, neighbour.pictures)).toEqual({ ok: false, reason: "wrong" });
  });

  it("locks after the allowed number of wrong codes; even the right code is refused while locked", async () => {
    const c = cards[1];
    for (let i = 1; i < MAX_PICTURE_TRIES; i++) {
      expect(await signInWithPictures(sql, door, c.userId, wrongCode(c.pictures))).toEqual({ ok: false, reason: "wrong" });
    }
    const last = await signInWithPictures(sql, door, c.userId, wrongCode(c.pictures));
    expect(last).toMatchObject({ ok: false, reason: "locked" });
    expect(await signInWithPictures(sql, door, c.userId, c.pictures)).toMatchObject({ ok: false, reason: "locked" });
    expect((await learnersOf(sql, SCHOOL, classId)).find((l) => l.userId === c.userId)?.locked).toBe(true);
  });

  it("the lock runs out by itself", async () => {
    const c = cards[1];
    await sql.query(`update primary_login_cards set locked_until = now() - interval '1 second' where user_id = $1`, [c.userId]);
    expect(await signInWithPictures(sql, door, c.userId, c.pictures)).toEqual({ ok: true, userId: c.userId });
  });

  it("re-issuing a card unlocks it and kills the old picture code", async () => {
    const c = cards[1];
    for (let i = 0; i < MAX_PICTURE_TRIES; i++) await signInWithPictures(sql, door, c.userId, wrongCode(c.pictures));
    const [fresh] = await issueCards(sql, SCHOOL, classId, teacher, [c.userId]);
    expect((await learnersOf(sql, SCHOOL, classId)).find((l) => l.userId === c.userId)?.locked).toBe(false);
    if (fresh.pictures.join() !== c.pictures.join()) {
      expect(await signInWithPictures(sql, door, c.userId, c.pictures)).toEqual({ ok: false, reason: "wrong" });
    }
    expect(await signInWithPictures(sql, door, c.userId, fresh.pictures)).toEqual({ ok: true, userId: c.userId });
    cards[1] = fresh;
  });

  it("a successful sign-in resets the wrong-try counter", async () => {
    const c = cards[0];
    for (let i = 1; i < MAX_PICTURE_TRIES; i++) await signInWithPictures(sql, door, c.userId, wrongCode(c.pictures));
    expect((await signInWithPictures(sql, door, c.userId, c.pictures)).ok).toBe(true);
    // A fresh run of wrong tries is needed to lock again.
    expect(await signInWithPictures(sql, door, c.userId, wrongCode(c.pictures))).toEqual({ ok: false, reason: "wrong" });
    expect((await signInWithPictures(sql, door, c.userId, c.pictures)).ok).toBe(true);
  });

  it("changing the door kills the old link; closing it kills the new one", async () => {
    const old = door;
    door = await openDoor(sql, SCHOOL, classId, teacher);
    expect(door).not.toBe(old);
    expect(await doorView(sql, old)).toBeNull();
    expect(await signInWithPictures(sql, old, cards[0].userId, cards[0].pictures)).toEqual({ ok: false, reason: "wrong" });
    expect((await signInWithPictures(sql, door, cards[0].userId, cards[0].pictures)).ok).toBe(true);

    await closeDoor(sql, SCHOOL, classId);
    expect(await doorView(sql, door)).toBeNull();
    expect(await signInWithPictures(sql, door, cards[0].userId, cards[0].pictures)).toEqual({ ok: false, reason: "wrong" });
  });

  it("rejects malformed door strings outright", async () => {
    for (const d of ["", "ABC", "a".repeat(11), "a".repeat(33), "abc-def-ghi-jkl", "' or 1=1 --"]) {
      expect(await doorView(sql, d)).toBeNull();
    }
  });

  it("isPictureCode accepts only three in-range integers", () => {
    expect(isPictureCode([0, 4, 8])).toBe(true);
    for (const v of [[0, 1], [0, 1, 2, 3], [0, 1, 9], [-1, 0, 0], [0.5, 1, 2], ["0", 1, 2], null, "012"]) {
      expect(isPictureCode(v)).toBe(false);
    }
  });
});
