import "server-only";
import { currentUser } from "@schools/auth/session";
import { anonymousLearningAllowed } from "@schools/auth/policy";
import type { SessionUser } from "@schools/auth/types";
import { getStoreHandle } from "@schools/store";
import type { Grade, PrimaryLesson } from "./content/types";
import { isLessonOpen, lessonStates, placementForLearner, type PrimaryPlacement } from "./store";

/**
 * Who is looking at a primary lesson, and what that lets them do.
 *
 * - **learner**: a student in a class with a primary grade. Sees their grade's
 *   published lessons; their autosave and every Check are recorded.
 * - **preview**: a teacher or admin (or anyone in local development). Sees
 *   every grade, can press Check and get the real grader's answer, and nothing
 *   is written: a teacher trying the lesson before the class must not appear
 *   in the class's results.
 *
 * A student with no primary class gets null — they are a grade-9 learner and
 * this surface is not theirs.
 */
export type PrimaryViewer =
  | { mode: "learner"; user: SessionUser; placement: PrimaryPlacement }
  | { mode: "preview"; user: SessionUser | null };

export async function primaryViewer(): Promise<PrimaryViewer | null> {
  const user = await currentUser();
  if (!user) return anonymousLearningAllowed() ? { mode: "preview", user: null } : null;
  if (user.role !== "student") return { mode: "preview", user };
  const { sql } = await getStoreHandle();
  const placement = await placementForLearner(sql, user.userId);
  return placement ? { mode: "learner", user, placement } : null;
}

export function canOpen(viewer: PrimaryViewer, lesson: PrimaryLesson): boolean {
  if (viewer.mode === "preview") return true;
  return lesson.status === "published" && lesson.grade === viewer.placement.grade;
}

export function gradesFor(viewer: PrimaryViewer): Grade[] {
  return viewer.mode === "learner" ? [viewer.placement.grade] : [1, 2, 3, 4, 5];
}

/**
 * canOpen, and for a learner also "has the teacher not closed it" for their
 * class. Preview sees everything.
 */
export async function canOpenNow(viewer: PrimaryViewer, lesson: PrimaryLesson): Promise<boolean> {
  if (!canOpen(viewer, lesson)) return false;
  if (viewer.mode === "preview") return true;
  if (!viewer.placement.classId) return true;
  const { sql } = await getStoreHandle();
  return isLessonOpen(lesson, await lessonStates(sql, viewer.placement.schoolId, viewer.placement.classId));
}

/**
 * Where a signed-in user's home is. A primary learner's is /primary: the
 * grade-9 home is not theirs, and a six-year-old who lands on it is lost.
 */
export async function homePathFor(user: SessionUser): Promise<string> {
  if (user.role !== "student") return "/teacher";
  const { sql } = await getStoreHandle();
  return (await placementForLearner(sql, user.userId)) ? "/primary" : "/home";
}
