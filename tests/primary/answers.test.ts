import { describe, expect, it } from "vitest";
import { LESSONS } from "@schools/primary/content";
import { toPublicLesson } from "@schools/primary/content/public";
import { checkChoice, checkOrder, stableShuffle } from "@schools/primary/answers";
import type { ChoiceTask, OrderTask } from "@schools/primary/content/types";

const tasks = LESSONS.flatMap((l) => l.tasks);
const choice = tasks.find((t): t is ChoiceTask => t.kind === "choice")!;
const order = tasks.find((t): t is OrderTask => t.kind === "order")!;

describe("answers", () => {
  it("checks a choice and refuses an option that does not exist", () => {
    expect(checkChoice(choice, choice.correct)).toEqual({ passed: true, feedback: null });
    const wrong = choice.options.find((o) => o.id !== choice.correct)!.id;
    expect(checkChoice(choice, wrong)).toEqual({ passed: false, feedback: choice.hint });
    expect(checkChoice(choice, "nope")).toBeNull();
    expect(checkChoice(choice, 3)).toBeNull();
  });

  it("checks an order and refuses anything but a permutation of its steps", () => {
    const ids = order.steps.map((s) => s.id);
    expect(checkOrder(order, ids)?.passed).toBe(true);
    expect(checkOrder(order, [...ids].reverse())?.passed).toBe(false);
    expect(checkOrder(order, ids.slice(1))).toBeNull();
    expect(checkOrder(order, [ids[0], ...ids.slice(0, -1)])).toBeNull();
    expect(checkOrder(order, "x")).toBeNull();
  });

  it("never shuffles into the answer", () => {
    for (const t of tasks.filter((t): t is OrderTask => t.kind === "order")) {
      const shown = stableShuffle(t.steps, t.id).map((s) => s.id);
      expect(shown).not.toEqual(t.steps.map((s) => s.id));
      expect([...shown].sort()).toEqual(t.steps.map((s) => s.id).sort());
    }
  });
});

describe("what the browser receives", () => {
  it("carries no answer key, reference, wrong program or check", () => {
    for (const lesson of LESSONS) {
      const json = JSON.stringify(toPublicLesson(lesson));
      expect(json).not.toMatch(/"(correct|reference|wrong|checks|scenarios)"/);
      for (const t of lesson.tasks) {
        if (t.kind === "order") {
          const shown = toPublicLesson(lesson).tasks.find((p) => p.id === t.id) as OrderTask;
          expect(shown.steps.map((s) => s.id)).not.toEqual(t.steps.map((s) => s.id));
        }
      }
    }
  });
});
