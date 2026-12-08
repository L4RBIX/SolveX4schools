import { describe, expect, it } from "vitest";
import { LESSONS } from "@schools/primary/content";
import { publicTask } from "@schools/primary/answers";
import type { ChoiceTask, Picture, PrimaryTask } from "@schools/primary/content/types";
import { loadLanguages, parse } from "scratchblocks/syntax/index.js";
import ru from "scratchblocks/locales/ru.json";

/**
 * The visual side of the primary content: grades 1–2 learn from pictures and
 * real blocks, and nothing on screen (a hint, where the right option sits)
 * gives the answer away.
 */

const GRADES = [1, 2, 3, 4, 5] as const;
const tasksOf = (grade: number) => LESSONS.filter((l) => l.grade === grade).flatMap((l) => l.tasks);
const choices = (grade: number) => tasksOf(grade).filter((t): t is ChoiceTask => t.kind === "choice");

function pictures(task: PrimaryTask): Picture[] {
  const out: Picture[] = (task.showMe ?? []).map((s) => s.picture);
  if (task.kind === "choice") out.push(...task.options.flatMap((o) => (o.picture ? [o.picture] : [])));
  if (task.kind === "order") out.push(...task.steps.flatMap((s) => (s.picture ? [s.picture] : [])));
  if (task.kind === "match") out.push(...task.pairs.flatMap((p) => (p.picture ? [p.picture] : [])));
  if (task.kind === "learn") out.push(...(task.pictures ?? []).map((p) => p.picture));
  return out;
}

/** Something to look at besides words: a picture, real blocks, or the Scratch editor itself. */
function isVisual(task: PrimaryTask): boolean {
  if (task.kind === "scratch") return true;
  if (pictures(task).length > 0) return true;
  if ((task.kind === "choice" || task.kind === "learn") && task.code) return true;
  return task.kind === "order" && !!task.blocks;
}

loadLanguages({ ru });

/** Block names scratchblocks does not know: they render red, a block the editor does not have. */
function unknownBlocks(code: string): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const n = node as { info?: { category?: string }; children?: unknown[]; blocks?: unknown[]; scripts?: unknown[]; stringify?: () => string };
    if (n.info?.category === "obsolete") out.push(n.stringify?.() ?? "?");
    for (const k of ["scripts", "blocks", "children"] as const) n[k]?.forEach(walk);
    if ("value" in n) walk((n as { value: unknown }).value);
  };
  walk(parse(code, { languages: ["ru", "en"] }));
  return out;
}

describe("primary visual content", () => {
  it("writes every block a real Scratch block, in ru and kk", () => {
    const bad: string[] = [];
    for (const task of LESSONS.flatMap((l) => l.tasks)) {
      const codes = [
        ...((task.kind === "choice" || task.kind === "learn") && task.code ? [task.code] : []),
        ...(task.kind === "order" && task.blocks ? task.steps.map((s) => s.label) : []),
      ];
      for (const c of codes) {
        for (const lang of ["ru", "kk"] as const) {
          const code = c[lang];
          if (code) bad.push(...unknownBlocks(code).map((b) => `${task.id} (${lang}): ${b}`));
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("pictures every grade 1 task and nearly every grade 2 task", () => {
    const g1 = tasksOf(1).filter((t) => !isVisual(t)).map((t) => t.id);
    expect(g1).toEqual([]);
    const g2 = tasksOf(2);
    const share = g2.filter(isVisual).length / g2.length;
    expect(share, g2.filter((t) => !isVisual(t)).map((t) => t.id).join(", ")).toBeGreaterThanOrEqual(0.85);
  });

  it("uses only local pictures", () => {
    for (const task of LESSONS.flatMap((l) => l.tasks)) {
      for (const p of pictures(task)) {
        if ("asset" in p) expect(p.asset, task.id).not.toMatch(/^(https?:)?\/\//);
        else expect("emoji" in p || "art" in p, task.id).toBe(true);
      }
    }
  });

  it("gives order-the-blocks tasks real Scratch block labels", () => {
    const blockTasks = LESSONS.flatMap((l) => l.tasks).filter((t) => t.kind === "order" && t.blocks);
    expect(blockTasks.length).toBeGreaterThanOrEqual(4);
    for (const task of blockTasks) {
      if (task.kind !== "order") continue;
      for (const s of task.steps) {
        // An input in brackets or parentheses: "идти (50) шагов", "говорить [Привет!]".
        expect(s.label.ru, task.id).toMatch(/[[(]/);
        expect(s.label.kk, task.id).toMatch(/[[(]/);
        // kk keeps Russian block names (translated on screen), so the block skeleton matches ru.
        expect((s.label.kk ?? "").replace(/\[[^\]]*\]/g, "[]"), task.id).toBe(s.label.ru.replace(/\[[^\]]*\]/g, "[]"));
      }
    }
  });

  for (const grade of GRADES) {
    describe(`grade ${grade}`, () => {
      it("never names the right option in a choice hint", () => {
        const leaks: string[] = [];
        for (const task of choices(grade)) {
          const right = task.options.find((o) => o.id === task.correct)!;
          for (const lang of ["ru", "kk"] as const) {
            const label = (right.label[lang] ?? "").toLowerCase().replace(/[«»"!?.]/g, "").trim();
            if (label.length < 4) continue;
            // Whole words only: "салыстыр" (compare) is not "алыс" (far).
            const word = new RegExp(`(?<!\\p{L})${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "u");
            if (word.test((task.hint[lang] ?? "").toLowerCase())) leaks.push(`${task.id} (${lang}): ${label}`);
          }
        }
        expect(leaks).toEqual([]);
      });

      it("does not keep the right option first on screen", () => {
        const tasks = choices(grade);
        let first = 0;
        for (const task of tasks) {
          const shown = publicTask(task) as unknown as ChoiceTask;
          expect("correct" in shown, task.id).toBe(false);
          expect(shown.options.map((o) => o.id).sort()).toEqual(task.options.map((o) => o.id).sort());
          if (shown.options[0]!.id === task.correct) first++;
        }
        expect(first / tasks.length).toBeLessThanOrEqual(0.4);
      });

      it("shows options in the same order every time", () => {
        for (const task of choices(grade)) {
          const a = (publicTask(task) as unknown as ChoiceTask).options.map((o) => o.id);
          const b = (publicTask(task) as unknown as ChoiceTask).options.map((o) => o.id);
          expect(a, task.id).toEqual(b);
        }
      });
    });
  }
});
