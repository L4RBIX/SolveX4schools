import type { Check, Localized } from "../grader/checks";
import type { ProjectSpec } from "../grader/build-project";
import type { Scenario } from "../grader/types";

/**
 * Primary ICT content, grades 1–5.
 *
 * The source of truth is the school's own calendar-thematic plan (КТП) for
 * «Информационно-коммуникационные технологии», 2026–2027: one per grade, with
 * lesson numbers, dates and the learning objectives (ЦО) of the state
 * programme. Every lesson here names the KTP lessons it serves and every task
 * names the one objective it produces evidence about, so a teacher reading
 * the class view sees their own plan, in their own codes.
 *
 * Nothing here invents objectives. A task without a KTP objective does not
 * belong in a KTP lesson.
 */

export type { Localized };

export type Grade = 1 | 2 | 3 | 4 | 5;

/** A learning objective as the KTP states it. `code` like "4.4.3.1". */
export interface Objective {
  code: string;
  text: Localized;
}

interface TaskBase {
  id: string;
  /** The KTP objective this task is evidence for. */
  objective: string;
  title: Localized;
  /** What to do. Short: two or three sentences a nine-year-old reads. */
  prompt: Localized;
}

/** Build or fix a Scratch project, graded by running it. */
export interface ScratchTask extends TaskBase {
  kind: "scratch";
  /** What the editor opens with. */
  starter: ProjectSpec;
  /**
   * A correct solution. Never shown to a learner; graded in CI against
   * `grading`, so a task whose checks reject a correct program cannot ship.
   */
  reference: ProjectSpec;
  /**
   * Programs that must FAIL, and the feedback they must get. The checks are
   * only as good as the wrong answers they have been shown to catch.
   */
  wrong?: { project: ProjectSpec; feedback: string }[];
  scenarios: Scenario[];
  checks: Check[];
}

/** Pick one answer. Used for "what will the program do?" and concept checks. */
export interface ChoiceTask extends TaskBase {
  kind: "choice";
  /**
   * Scratch code to read, in scratchblocks syntax (Russian block names).
   * Rendered as real Scratch blocks.
   */
  code?: Localized;
  options: { id: string; label: Localized }[];
  correct: string;
  /** Shown after a wrong pick. Explains where to look; does not give the answer. */
  hint: Localized;
}

/** Put steps in order. Used for "algorithm" objectives. */
export interface OrderTask extends TaskBase {
  kind: "order";
  /** In the CORRECT order here; shuffled on screen. */
  steps: { id: string; label: Localized }[];
  hint: Localized;
}

export type PrimaryTask = ScratchTask | ChoiceTask | OrderTask;

export interface PrimaryLesson {
  /** "g4-33" — grade and the first KTP lesson number. */
  id: string;
  grade: Grade;
  /** KTP lesson numbers this covers, e.g. [33, 34]. */
  ktp: [number, number];
  /** KTP date, ISO. */
  date: string;
  title: Localized;
  objectives: string[];
  tasks: PrimaryTask[];
  status: "draft" | "published";
}
