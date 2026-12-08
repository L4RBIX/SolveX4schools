import { g1_33 } from "./lessons/g1-33";
import { g1_35 } from "./lessons/g1-35";
import { g1_37 } from "./lessons/g1-37";
import { g1_39 } from "./lessons/g1-39";
import { g1_41 } from "./lessons/g1-41";
import { g1_43 } from "./lessons/g1-43";
import { g1_45 } from "./lessons/g1-45";
import { g1_47 } from "./lessons/g1-47";
import { g1_49 } from "./lessons/g1-49";
import { g2_33 } from "./lessons/g2-33";
import { g2_35 } from "./lessons/g2-35";
import { g2_37 } from "./lessons/g2-37";
import { g2_39 } from "./lessons/g2-39";
import { g2_41 } from "./lessons/g2-41";
import { g2_43 } from "./lessons/g2-43";
import { g2_45 } from "./lessons/g2-45";
import { g2_47 } from "./lessons/g2-47";
import { g2_49 } from "./lessons/g2-49";
import { g2_51 } from "./lessons/g2-51";
import { g3_33 } from "./lessons/g3-33";
import { g3_35 } from "./lessons/g3-35";
import { g3_37 } from "./lessons/g3-37";
import { g3_39 } from "./lessons/g3-39";
import { g3_41 } from "./lessons/g3-41";
import { g3_43_mock } from "./lessons/g3-43-mock";
import { g3_43 } from "./lessons/g3-43";
import { g3_45 } from "./lessons/g3-45";
import { g3_47 } from "./lessons/g3-47";
import { g3_49_mock } from "./lessons/g3-49-mock";
import { g3_49 } from "./lessons/g3-49";
import { g3_51 } from "./lessons/g3-51";
import { g4_33 } from "./lessons/g4-33";
import { g4_35 } from "./lessons/g4-35";
import { g4_37 } from "./lessons/g4-37";
import { g4_39 } from "./lessons/g4-39";
import { g4_41_mock } from "./lessons/g4-41-mock";
import { g4_41 } from "./lessons/g4-41";
import { g4_43 } from "./lessons/g4-43";
import { g4_45 } from "./lessons/g4-45";
import { g4_47 } from "./lessons/g4-47";
import { g4_49 } from "./lessons/g4-49";
import { g4_51 } from "./lessons/g4-51";
import { g5_33 } from "./lessons/g5-33";
import { g5_35 } from "./lessons/g5-35";
import { g5_37 } from "./lessons/g5-37";
import { g5_39 } from "./lessons/g5-39";
import { g5_41 } from "./lessons/g5-41";
import { g5_43_mock } from "./lessons/g5-43-mock";
import { g5_43 } from "./lessons/g5-43";
import { g5_45 } from "./lessons/g5-45";
import { g5_47 } from "./lessons/g5-47";
import { g5_49 } from "./lessons/g5-49";
import { g5_51 } from "./lessons/g5-51";
import type { Grade, PrimaryLesson, PrimaryTask } from "./types";

/**
 * Every primary lesson, in KTP order per grade. The content test
 * (tests/primary/content.test.ts) holds each one to the KTP and grades every
 * Scratch task's reference and wrong programs.
 */
export const LESSONS: readonly PrimaryLesson[] = [
  g1_33, g1_35, g1_37, g1_39, g1_41, g1_43, g1_45, g1_47, g1_49,
  g2_33, g2_35, g2_37, g2_39, g2_41, g2_43, g2_45, g2_47, g2_49, g2_51,
  g3_33, g3_35, g3_37, g3_39, g3_41, g3_43_mock, g3_43, g3_45, g3_47, g3_49_mock, g3_49, g3_51,
  g4_33, g4_35, g4_37, g4_39, g4_41_mock, g4_41, g4_43, g4_45, g4_47, g4_49, g4_51,
  g5_33, g5_35, g5_37, g5_39, g5_41, g5_43_mock, g5_43, g5_45, g5_47, g5_49, g5_51,
];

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
