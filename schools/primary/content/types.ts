import type { Check, Localized } from "../grader/checks";
import type { ProjectSpec } from "../grader/build-project";
import type { Scenario } from "../grader/types";
import type { ArtKey } from "../grader/own-art";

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

/**
 * A picture: one of SolveX's own costumes (`art/`), or a Scratch library
 * asset by md5ext — both served from /scratch/library — or an emoji.
 */
export type Picture = { art: ArtKey } | { asset: string } | { emoji: string };

interface TaskBase {
  id: string;
  /** The KTP objective this task is evidence for. */
  objective: string;
  title: Localized;
  /** What to do. Short: two or three sentences a nine-year-old reads. */
  prompt: Localized;
  /**
   * Picture steps for children who do not read yet (grades 1–2): shown above
   * the task, each a picture and a few words, and read aloud on request.
   */
  showMe?: { picture: Picture; text: Localized }[];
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
   * Other correct solutions — a different loop count, another block that
   * does the same job, the steps in another valid order. Graded in CI like
   * the reference: the checks test behaviour, and these prove they do not
   * quietly demand one particular program.
   */
  also?: ProjectSpec[];
  /**
   * Programs that must FAIL, and the feedback they must get. The checks are
   * only as good as the wrong answers they have been shown to catch.
   */
  wrong?: { project: ProjectSpec; feedback: string }[];
  /** Other names a sprite the child creates may have; see `GradingSpec.aliases`. */
  aliases?: Record<string, string[]>;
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
  options: { id: string; label: Localized; picture?: Picture }[];
  correct: string;
  /** Shown after a wrong pick. Explains where to look; does not give the answer. */
  hint: Localized;
}

/** Put steps in order. Used for "algorithm" objectives. */
export interface OrderTask extends TaskBase {
  kind: "order";
  /** In the CORRECT order here; shuffled on screen. */
  steps: { id: string; label: Localized; picture?: Picture }[];
  /**
   * The steps are Scratch blocks: each label is one block in scratchblocks
   * syntax with Russian block names («идти (50) шагов», «говорить [Привет!]»)
   * and is shown as the real block — in the Kazakh editor's words when the
   * page is in Kazakh. The kk label keeps the same syntax with Kazakh text in
   * the brackets.
   */
  blocks?: boolean;
  hint: Localized;
}

/** Join each left item to its right item. Used for "what is it for?" objectives. */
export interface MatchTask extends TaskBase {
  kind: "match";
  /** Correct pairs; the right column is shuffled on screen. */
  pairs: { id: string; left: Localized; picture?: Picture; right: Localized }[];
  hint: Localized;
}

/**
 * Read (or listen) and look: the short explanation a lesson starts with.
 * Done when the child presses "Понятно"; it is not evidence for an objective
 * and the teacher's ЦО summary leaves it out.
 */
export interface LearnTask extends TaskBase {
  kind: "learn";
  body: Localized[];
  code?: Localized;
  pictures?: { picture: Picture; caption: Localized }[];
}

export type PrimaryTask = ScratchTask | ChoiceTask | OrderTask | MatchTask | LearnTask;

/**
 * What a mock test prepares for. SolveX does not run the school's СОР or СОЧ
 * — those stay with the school and its own forms. A mock is practice shaped
 * like the real thing: the same objectives from the KTP, with hints, retries
 * and a review of what to go back to. It records no marks.
 */
export interface Prep {
  /** "sor" — a section СОР (БЖБ); "soch" — the term СОЧ (ТЖБ). */
  for: "sor" | "soch";
  number: 1 | 2 | null;
  /** The section it prepares for, as the KTP names it, e.g. "3.3А Алгоритмы в Scratch". */
  section: Localized;
}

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
  /**
   * "review" — the KTP's Повторение; "mock" — a practice test on the KTP row
   * of a СОР or СОЧ (see `Prep`). Every kind keeps hints and retries.
   */
  kind?: "lesson" | "review" | "mock";
  prep?: Prep;
  /** One emoji for the lesson card — what a six-year-old recognises the lesson by. */
  icon?: string;
  tasks: PrimaryTask[];
  status: "draft" | "published";
}
