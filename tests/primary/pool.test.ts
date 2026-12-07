import { describe, expect, it } from "vitest";
import { gradeInWorker } from "@schools/primary/grader/pool";
import { move, project, repeat, sprite, whenFlag } from "@schools/primary/grader/build-project";
import type { GradingSpec } from "@schools/primary/grader/grade";

const fb = (ru: string) => ({ ru, kk: ru });
const spec: GradingSpec = {
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 30 }] }],
  checks: [{ kind: "position", scenario: "run", sprite: "Кот", x: { min: 95, max: 105 }, feedback: fb("Кот не дошёл.") }],
};
const bytes = (steps: number) =>
  new TextEncoder().encode(JSON.stringify(project({ sprites: [sprite("Кот", {}, [[whenFlag(), repeat(2, [move(steps)])]])] })));

describe("gradeInWorker", () => {
  it("grades in the worker thread, and the host's clock is untouched", async () => {
    const before = Date.now();
    const [good, bad] = await Promise.all([gradeInWorker(bytes(50), spec), gradeInWorker(bytes(10), spec)]);
    expect(good).toMatchObject({ ok: true, passed: true });
    expect(bad).toMatchObject({ ok: true, passed: false, firstFailure: { ru: "Кот не дошёл." } });
    expect(Math.abs(Date.now() - before)).toBeLessThan(15_000);
  });
});
