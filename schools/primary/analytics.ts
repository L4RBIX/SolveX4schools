/**
 * Class analytics for the primary teacher's room, pure functions over the
 * class payload (no server, no browser), so they are unit-tested as they are.
 * Practice results, never marks.
 */

export interface LessonLike<T extends { id: string; kind: string; objective: string } = { id: string; kind: string; objective: string }> {
  tasks: T[];
}
export interface CellLike {
  userId: string;
  taskId: string;
  tries: number;
  passed: boolean;
  triesToPass: number | null;
}

export interface TaskStat<L extends LessonLike = LessonLike> {
  lesson: L;
  task: L["tasks"][number];
  /** Learners who tried at least once. */
  tried: number;
  passed: number;
  /** Tries to pass, or tries so far for those who have not. */
  avgTries: number;
}

export function taskStats<L extends LessonLike>(lessons: L[], cells: CellLike[]): TaskStat<L>[] {
  const byTask = new Map<string, CellLike[]>();
  for (const c of cells) byTask.set(c.taskId, [...(byTask.get(c.taskId) ?? []), c]);
  return lessons.flatMap((lesson) =>
    lesson.tasks.map((task) => {
      const list = byTask.get(task.id) ?? [];
      return {
        lesson,
        task,
        tried: list.length,
        passed: list.filter((c) => c.passed).length,
        avgTries: list.length ? list.reduce((s, c) => s + (c.triesToPass ?? c.tries), 0) / list.length : 0,
      };
    }),
  );
}

/** At least this many learners must have tried a task before it can be called difficult. */
export const MIN_TRIED = 3;

/** Tasks a real part of the class tried and found hard: under 70% passed, or 2.5+ tries on average. Hardest first. */
export function difficult<L extends LessonLike>(stats: TaskStat<L>[], limit = 6): TaskStat<L>[] {
  return stats
    .filter((s) => s.task.kind !== "learn" && s.tried >= MIN_TRIED && (s.passed / s.tried < 0.7 || s.avgTries >= 2.5))
    .sort((a, b) => a.passed / a.tried - b.passed / b.tried || b.avgTries - a.avgTries)
    .slice(0, limit);
}

/** A learner has mastered an objective when they passed at least this share of its tasks. */
export const MASTERY = 0.8;

export function objectiveShares(
  lessons: LessonLike[],
  roster: { userId: string }[],
  passed: (userId: string, taskId: string) => boolean,
): { code: string; tasks: number; mastered: number; started: number; average: number }[] {
  const byObjective = new Map<string, string[]>();
  for (const l of lessons) for (const t of l.tasks) if (t.kind !== "learn") byObjective.set(t.objective, [...(byObjective.get(t.objective) ?? []), t.id]);
  return [...byObjective].map(([code, ids]) => {
    const shares = roster.map((r) => ids.filter((id) => passed(r.userId, id)).length / ids.length);
    return {
      code,
      tasks: ids.length,
      mastered: shares.filter((x) => x >= MASTERY).length,
      started: shares.filter((x) => x > 0).length,
      average: shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : 0,
    };
  });
}
