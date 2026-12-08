import { describe, expect, it } from "vitest";
import { MASTERY, difficult, objectiveShares, taskStats } from "@schools/primary/analytics";

const lessons = [
  {
    id: "l1",
    tasks: [
      { id: "a", kind: "scratch", objective: "1.1.1.1" },
      { id: "b", kind: "choice", objective: "1.1.1.1" },
      { id: "intro", kind: "learn", objective: "1.1.1.1" },
    ],
  },
  { id: "mock", tasks: [{ id: "m", kind: "scratch", objective: "1.1.1.1" }, { id: "x", kind: "order", objective: "1.2.1.1" }] },
];
const cell = (userId: string, taskId: string, tries: number, triesToPass: number | null) => ({ userId, taskId, tries, passed: triesToPass !== null, triesToPass });

describe("taskStats / difficult", () => {
  it("a task most of the class failed is difficult; an easy one is not; too few tries says nothing", () => {
    const cells = [
      ...["u1", "u2", "u3", "u4"].map((u, i) => cell(u, "a", 4, i === 0 ? 4 : null)), // 1/4 passed
      ...["u1", "u2", "u3", "u4"].map((u) => cell(u, "b", 1, 1)), // all first try
      cell("u1", "x", 5, null),
      cell("u2", "x", 5, null), // only two tried
    ];
    const stats = taskStats(lessons, cells);
    const a = stats.find((s) => s.task.id === "a")!;
    expect(a).toMatchObject({ tried: 4, passed: 1 });
    expect(a.avgTries).toBe(4);
    expect(difficult(stats).map((s) => s.task.id)).toEqual(["a"]);
  });

  it("many tries counts even when everyone got there", () => {
    const cells = ["u1", "u2", "u3"].map((u) => cell(u, "b", 3, 3));
    expect(difficult(taskStats(lessons, cells)).map((s) => s.task.id)).toEqual(["b"]);
  });

  it("explanations are never difficult, and the hardest comes first", () => {
    const cells = [
      ...["u1", "u2", "u3"].map((u) => cell(u, "intro", 9, null)),
      ...["u1", "u2", "u3"].map((u, i) => cell(u, "a", 2, i < 2 ? 2 : null)), // 2/3
      ...["u1", "u2", "u3"].map((u) => cell(u, "m", 2, null)), // 0/3
    ];
    expect(difficult(taskStats(lessons, cells)).map((s) => s.task.id)).toEqual(["m", "a"]);
  });
});

describe("objectiveShares", () => {
  const roster = [{ userId: "u1" }, { userId: "u2" }, { userId: "u3" }];
  it(`mastered at ${MASTERY * 100}% of an objective's tasks, mock tasks included, explanations not`, () => {
    const done = new Set(["u1:a", "u1:b", "u1:m", "u2:a", "u2:b", "u3:x"]);
    const rows = objectiveShares(lessons, roster, (u, t) => done.has(`${u}:${t}`));
    const o1 = rows.find((r) => r.code === "1.1.1.1")!;
    expect(o1.tasks).toBe(3); // a, b, m — not intro
    expect(o1.mastered).toBe(1); // u1 3/3; u2 2/3 < 0.8
    expect(o1.started).toBe(2);
    expect(o1.average).toBeCloseTo((1 + 2 / 3 + 0) / 3);
    expect(rows.find((r) => r.code === "1.2.1.1")).toMatchObject({ tasks: 1, mastered: 1, started: 1 });
  });
});
