import "server-only";
import { requireClassAccess, deny } from "@schools/auth/guard";
import type { SessionUser } from "@schools/auth/types";
import { getStoreHandle } from "@schools/store";
import type { SqlExecutor } from "@schools/store/sql";
import type { Grade } from "./content/types";
import { isLearnerInClass } from "./roster";

export interface PrimaryClassAccess {
  sql: SqlExecutor;
  user: SessionUser;
  schoolId: string;
  classId: string;
  grade: Grade;
  className: string;
}

/**
 * The guard for every primary teacher route: `requireClassAccess` (this
 * class's teacher, or an admin of its school; anything else 404), and the class
 * must be a primary class — these routes never add children to, or read, a
 * grade-9 class.
 */
export async function primaryClassAccess(classId: string): Promise<PrimaryClassAccess | Response> {
  const access = await requireClassAccess(classId);
  if (!access.ok) return deny(access.status, access.reason);
  const { sql } = await getStoreHandle();
  const r = await sql.query<{ grade: number; name: string }>(
    `select g.grade, c.name from primary_class_grades g
       join school_classes c on c.school_id = g.school_id and c.class_id = g.class_id
      where g.school_id = $1 and g.class_id = $2`,
    [access.value.schoolId, classId],
  );
  if (!r.rows[0]) return deny(404, "not_found");
  return { sql, user: access.value.user, schoolId: access.value.schoolId, classId, grade: r.rows[0].grade as Grade, className: r.rows[0].name };
}

/** primaryClassAccess, and the learner in the URL is in that class (else 404). */
export async function primaryLearnerAccess(classId: string, userId: string): Promise<PrimaryClassAccess | Response> {
  const a = await primaryClassAccess(classId);
  if (a instanceof Response) return a;
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !(await isLearnerInClass(a.sql, a.schoolId, classId, userId))) return deny(404, "not_found");
  return a;
}

export async function jsonBody<T>(req: Request): Promise<T | Response> {
  try {
    return (await req.json()) as T;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
}

export const NO_STORE = { "cache-control": "no-store" } as const;

/** Names from a pasted list: one per line (or comma-separated), trimmed, at most 60. */
export function parseNames(input: unknown): string[] | null {
  const raw = Array.isArray(input) ? input : typeof input === "string" ? input.split(/[\n,;]+/) : null;
  if (!raw || !raw.every((x) => typeof x === "string")) return null;
  const names = (raw as string[]).map((s) => s.trim().replace(/\s+/g, " ")).filter((s) => s.length > 0);
  if (names.length > 60 || names.some((n) => n.length > 128)) return null;
  return names;
}
