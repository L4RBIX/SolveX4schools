import { g1_33 } from "./lessons/g1-33";
import { g2_33 } from "./lessons/g2-33";
import { g3_33 } from "./lessons/g3-33";
import { g4_33 } from "./lessons/g4-33";
import { g5_33 } from "./lessons/g5-33";
import type { Grade, PrimaryLesson, PrimaryTask } from "./types";

/**
 * Every primary lesson, in KTP order per grade. The content test
 * (tests/primary/content.test.ts) holds each one to the KTP and grades every
 * Scratch task's reference and wrong programs.
 */
export const LESSONS: readonly PrimaryLesson[] = [g1_33, g2_33, g3_33, g4_33, g5_33];

const byId = new Map(LESSONS.map((l) => [l.id, l]));
const taskIndex = new Map<string, { lesson: PrimaryLesson; task: PrimaryTask }>(
  LESSONS.flatMap((lesson) => lesson.tasks.map((task) => [task.id, { lesson, task }] as const)),
);

export function lessonsFor(grade: Grade, opts: { includeDrafts?: boolean } = {}): PrimaryLesson[] {
  return LESSONS.filter((l) => l.grade === grade && (opts.includeDrafts || l.status === "published")).sort(
    (a, b) => a.ktp[0] - b.ktp[0],
  );
}

export function findLesson(id: string): PrimaryLesson | undefined {
  return byId.get(id);
}

export function findTask(id: string): { lesson: PrimaryLesson; task: PrimaryTask } | undefined {
  return taskIndex.get(id);
}
