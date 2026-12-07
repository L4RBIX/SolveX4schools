import { project } from "../grader/build-project";
import { publicTask } from "../answers";
import type { ChoiceTask, LearnTask, Localized, MatchTask, OrderTask, Picture, PrimaryLesson, ScratchTask, Sor } from "./types";


/**
 * A lesson as the browser receives it: no answer keys, no reference
 * solutions, no checks. Scratch tasks carry their starter as project.json.
 */

export type PublicScratchTask = Omit<ScratchTask, "starter" | "reference" | "wrong" | "scenarios" | "checks"> & {
  starterJson: string;
};
export type PublicChoiceTask = Omit<ChoiceTask, "correct">;
export type PublicOrderTask = OrderTask;
export type PublicMatchTask = Omit<MatchTask, "pairs"> & {
  left: { id: string; label: Localized; picture?: Picture }[];
  right: { id: string; label: Localized }[];
};
export type PublicLearnTask = LearnTask;
export type PublicTask = PublicScratchTask | PublicChoiceTask | PublicOrderTask | PublicMatchTask | PublicLearnTask;

export interface PublicLesson {
  id: string;
  grade: number;
  ktp: [number, number];
  date: string;
  title: Localized;
  objectives: string[];
  kind: "lesson" | "review" | "sor";
  icon?: string;
  /** Criteria and descriptors: what the child is assessed on, which they may read. */
  sor?: Sor;
  tasks: PublicTask[];
}

export function toPublicLesson(lesson: PrimaryLesson): PublicLesson {
  return {
    id: lesson.id,
    grade: lesson.grade,
    ktp: lesson.ktp,
    date: lesson.date,
    title: lesson.title,
    objectives: lesson.objectives,
    kind: lesson.kind ?? "lesson",
    ...(lesson.icon ? { icon: lesson.icon } : {}),
    ...(lesson.sor ? { sor: lesson.sor } : {}),
    tasks: lesson.tasks.map((task): PublicTask => {
      if (task.kind === "scratch") {
        // Built field by field: a new field on ScratchTask stays server-side until someone decides otherwise.
        return {
          id: task.id,
          kind: "scratch",
          objective: task.objective,
          title: task.title,
          prompt: task.prompt,
          ...(task.showMe ? { showMe: task.showMe } : {}),
          starterJson: JSON.stringify(project(task.starter)),
        };
      }
      const out = publicTask(task) as PublicTask;
      // A СОР shows no hints: they would be the answer to an assessment.
      return lesson.kind === "sor" && "hint" in out ? ({ ...out, hint: { ru: "" } } as PublicTask) : out;
    }),
  };
}
