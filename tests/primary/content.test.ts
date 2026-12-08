import { describe, expect, it } from "vitest";
import { LESSONS } from "@schools/primary/content";
import { OBJECTIVES } from "@schools/primary/content/objectives";
import type { ScratchTask } from "@schools/primary/content/types";
import { project } from "@schools/primary/grader/build-project";
import { grade } from "@schools/primary/grader/grade";
import { loadVmModule } from "@schools/primary/grader/vm-module";

const vm = loadVmModule();
const json = (spec: Parameters<typeof project>[0]) => JSON.stringify(project(spec));
const scratchTasks = LESSONS.flatMap((l) => l.tasks.filter((t): t is ScratchTask => t.kind === "scratch"));

describe("primary content holds to the KTP", () => {
  it("has unique lesson and task ids", () => {
    const lessonIds = LESSONS.map((l) => l.id);
    const taskIds = LESSONS.flatMap((l) => l.tasks.map((t) => t.id));
    expect(new Set(lessonIds).size).toBe(lessonIds.length);
    expect(new Set(taskIds).size).toBe(taskIds.length);
  });

  for (const lesson of LESSONS) {
    describe(lesson.id, () => {
      it("names a lesson of its own grade and only KTP objectives", () => {
        // A mock test on a KTP row it shares with a lesson ("СОР1. 3.3В
        // Робототехника", "СОР2. Повторение") is its own entry, "g3-43-mock".
        const base = `g${lesson.grade}-${lesson.ktp[0]}`;
        expect([base, ...(lesson.kind === "mock" ? [`${base}-mock`] : [])]).toContain(lesson.id);
        for (const code of lesson.objectives) {
          expect(OBJECTIVES.has(code), code).toBe(true);
          expect(code.startsWith(`${lesson.grade}.`), code).toBe(true);
        }
      });

      it("gives every task one of the lesson's objectives", () => {
        for (const task of lesson.tasks) {
          expect(lesson.objectives, task.id).toContain(task.objective);
          expect(task.id.startsWith(`${lesson.id}-`), task.id).toBe(true);
        }
        // Each objective the lesson claims gets evidence from some task.
        for (const code of lesson.objectives) {
          expect(lesson.tasks.some((t) => t.objective === code), code).toBe(true);
        }
      });

      it("has well-formed choice and order tasks", () => {
        for (const task of lesson.tasks) {
          if (task.kind === "choice") {
            const ids = task.options.map((o) => o.id);
            expect(new Set(ids).size, task.id).toBe(ids.length);
            expect(ids, task.id).toContain(task.correct);
          }
          if (task.kind === "order") {
            expect(task.steps.length, task.id).toBeGreaterThanOrEqual(3);
            expect(new Set(task.steps.map((s) => s.id)).size, task.id).toBe(task.steps.length);
          }
          if (task.kind === "match") {
            expect(task.pairs.length, task.id).toBeGreaterThanOrEqual(3);
            expect(new Set(task.pairs.map((p) => p.id)).size, task.id).toBe(task.pairs.length);
            expect(new Set(task.pairs.map((p) => p.right.ru)).size, `${task.id}: two answers read the same`).toBe(task.pairs.length);
          }
        }
      });

      // Every task is practice: a wrong answer always gets a hint, in each
      // language the lesson is written in.
      it("gives every wrong answer a hint", () => {
        const filled = (l: { ru: string; kk?: string }, where: string) => {
          expect(l.ru.trim(), where).not.toBe("");
          if (l.kk !== undefined) expect(l.kk.trim(), `${where} (kk)`).not.toBe("");
        };
        for (const task of lesson.tasks) {
          if (task.kind === "choice" || task.kind === "order" || task.kind === "match") filled(task.hint, task.id);
          if (task.kind === "scratch") task.checks.forEach((c, i) => filled(c.feedback, `${task.id} check ${i}`));
        }
      });

      /*
       * The pilot school teaches in both languages, so every word a child
       * reads has a Kazakh version. Code samples are the one exception: they
       * spell Scratch blocks, and a sample with Russian block names is
       * still the program the child sees in the editor.
       */
      it("has Kazakh for every text a child reads", () => {
        const missing: string[] = [];
        const walk = (v: unknown, path: string) => {
          if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`));
          if (!v || typeof v !== "object") return;
          const o = v as Record<string, unknown>;
          if (typeof o.ru === "string" && Object.keys(o).every((k) => k === "ru" || k === "kk")) {
            if (!path.endsWith(".code") && !(typeof o.kk === "string" && o.kk.trim())) missing.push(`${path}: ${o.ru.slice(0, 50)}`);
            return;
          }
          for (const [k, x] of Object.entries(o)) {
            if (k === "starter" || k === "reference" || k === "wrong" || k === "scenarios") continue;
            walk(x, `${path}.${k}`);
          }
        };
        walk(lesson, lesson.id);
        expect(missing).toEqual([]);
      });
    });
  }
});

describe("every Scratch task grades its own programs right", () => {
  for (const task of scratchTasks) {
    describe(task.id, () => {
      const spec = { scenarios: task.scenarios, checks: task.checks, aliases: task.aliases };

      it("passes the reference", async () => {
        const r = await grade(vm, json(task.reference), spec);
        expect(r.ok && r.firstFailure).toBe(null);
        expect(r).toMatchObject({ ok: true, passed: true });
      });

      for (const [i, other] of (task.also ?? []).entries()) {
        it(`passes alternative solution #${i + 1}`, async () => {
          const r = await grade(vm, json(other), spec);
          expect(r.ok && r.firstFailure).toBe(null);
        });
      }

      it("does not pass the starter", async () => {
        const r = await grade(vm, json(task.starter), spec);
        expect(r).toMatchObject({ ok: true, passed: false });
      });

      it("has at least one wrong program", () => {
        expect(task.wrong?.length ?? 0).toBeGreaterThan(0);
      });

      for (const [i, wrong] of (task.wrong ?? []).entries()) {
        it(`fails wrong #${i + 1} with its feedback`, async () => {
          const r = await grade(vm, json(wrong.project), spec);
          expect(r.ok && r.passed).toBe(false);
          expect(r.ok && r.firstFailure?.ru).toBe(wrong.feedback);
        });
      }
    });
  }
});
