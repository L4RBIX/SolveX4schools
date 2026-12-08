import { describe, expect, it } from "vitest";
import { grade, type GradingSpec } from "@schools/primary/grader/grade";
import { loadVmModule } from "@schools/primary/grader/vm-module";
import {
  move, project, repeat, sprite, whenFlag, say, sayFor, whenKey, changeX, forever, ifThen, keyPressed,
  repeatUntil, touching, LIBRARY_COSTUMES as C,
} from "@schools/primary/grader/build-project";

const vm = loadVmModule();
const json = (spec: Parameters<typeof project>[0]) => JSON.stringify(project(spec));
const fb = (ru: string) => ({ ru, kk: ru });

// 4.4.2.2 — "строить алгоритм с использованием цикла для эффективного решения задачи"
const walkWithLoop: GradingSpec = {
  scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 60 }] }],
  checks: [
    { kind: "spriteExists", sprite: "Кот", feedback: fb("Не переименовывай кота.") },
    { kind: "blockInside", outer: "control_repeat", inner: "motion_movesteps", sprite: "Кот", feedback: fb("Положи «идти» внутрь «повторить».") },
    { kind: "maxBlocks", max: 4, sprite: "Кот", feedback: fb("Программа длинная. Цикл может сделать её короче.") },
    { kind: "position", scenario: "run", sprite: "Кот", x: { min: 140, max: 160 }, feedback: fb("Кот не дошёл до звезды. Посчитай шаги.") },
  ],
};

const start = (scripts: Parameters<typeof sprite>[2]) => json({ sprites: [sprite("Кот", { x: -150 }, scripts)] });

describe("grade", () => {
  it("passes a loop that reaches the star", async () => {
    const r = await grade(vm, start([[whenFlag(), repeat(6, [move(50)])]]), walkWithLoop);
    expect(r).toMatchObject({ ok: true, passed: true, firstFailure: null });
  });

  it("passes a different loop that also reaches it", async () => {
    const r = await grade(vm, start([[whenFlag(), repeat(3, [move(100)])]]), walkWithLoop);
    expect(r).toMatchObject({ ok: true, passed: true });
  });

  it("fails copied blocks on the loop check, even though the cat arrives", async () => {
    const r = await grade(vm, start([[whenFlag(), move(50), move(50), move(50), move(50), move(50), move(50)]]), walkWithLoop);
    expect(r.ok && r.passed).toBe(false);
    expect(r.ok && r.firstFailure?.ru).toBe("Положи «идти» внутрь «повторить».");
    expect(r.ok && r.results[3].passed).toBe(true);
  });

  it("fails a loop with the wrong count on position", async () => {
    const r = await grade(vm, start([[whenFlag(), repeat(4, [move(50)])]]), walkWithLoop);
    expect(r.ok && r.firstFailure?.ru).toBe("Кот не дошёл до звезды. Посчитай шаги.");
  });

  it("ignores blocks that are not under a hat", async () => {
    const r = await grade(vm, start([[repeat(6, [move(50)])]]), walkWithLoop);
    expect(r.ok && r.firstFailure?.ru).toBe("Положи «идти» внутрь «повторить».");
  });

  it("reports a renamed sprite before anything else", async () => {
    const r = await grade(vm, json({ sprites: [sprite("Мурка", { x: -150 }, [[whenFlag(), repeat(6, [move(50)])]])] }), walkWithLoop);
    expect(r.ok && r.firstFailure?.ru).toBe("Не переименовывай кота.");
  });

  // 2.4.3.3 — "организовать текстовый диалог между персонажами"
  it("checks a dialogue in order", async () => {
    const spec: GradingSpec = {
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 200 }] }],
      checks: [
        {
          kind: "dialogue",
          scenario: "run",
          lines: [{ sprite: "Кот", text: "Привет!" }, { sprite: "Пёс", text: "Привет, Кот!" }],
          feedback: fb("Сначала говорит Кот, потом отвечает Пёс."),
        },
      ],
    };
    const good = json({
      sprites: [
        sprite("Кот", {}, [[whenFlag(), sayFor("Привет!", 2)]]),
        sprite("Пёс", {}, [[whenFlag(), { opcode: "control_wait", inputs: { DURATION: 2 } }, sayFor("Привет, Кот!", 2)]]),
      ],
    });
    const wrongOrder = json({
      sprites: [
        sprite("Кот", {}, [[whenFlag(), { opcode: "control_wait", inputs: { DURATION: 2 } }, sayFor("Привет!", 2)]]),
        sprite("Пёс", {}, [[whenFlag(), sayFor("Привет, Кот!", 2)]]),
      ],
    });
    expect(await grade(vm, good, spec)).toMatchObject({ passed: true });
    expect(await grade(vm, wrongOrder, spec)).toMatchObject({ passed: false });
  });

  it("treats two sprites speaking in the same frame as a tie for `strict`, whatever order the VM logged them", async () => {
    const strict = (first: string): GradingSpec => ({
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 90 }] }],
      checks: [{ kind: "dialogue", scenario: "run", lines: [{ sprite: first }], strict: true, feedback: fb(`${first} first`) }],
    });
    const together = json({
      sprites: [sprite("Пёс", {}, [[whenFlag(), sayFor("Гав!", 1)]]), sprite("Кот", {}, [[whenFlag(), sayFor("Мяу!", 1)]])],
    });
    const dogLater = json({
      sprites: [
        sprite("Пёс", {}, [[whenFlag(), { opcode: "control_wait", inputs: { DURATION: 1 } }, sayFor("Гав!", 1)]]),
        sprite("Кот", {}, [[whenFlag(), sayFor("Мяу!", 1)]]),
      ],
    });
    expect(await grade(vm, together, strict("Кот"))).toMatchObject({ passed: true });
    expect(await grade(vm, together, strict("Пёс"))).toMatchObject({ passed: true });
    expect(await grade(vm, dogLater, strict("Пёс"))).toMatchObject({ passed: false });
  });

  it("lets a dialogue line without a sprite be any hero but the last speaker", async () => {
    const spec: GradingSpec = {
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 150 }] }],
      checks: [{ kind: "dialogue", scenario: "run", lines: [{ sprite: "Кот" }, {}], minGap: 45, feedback: fb("по очереди") }],
    };
    const wait2 = { opcode: "control_wait", inputs: { DURATION: 2 } };
    const penguin = json({
      sprites: [sprite("Кот", {}, [[whenFlag(), sayFor("Привет!", 2)]]), sprite("Пингвин", {}, [[whenFlag(), wait2, sayFor("Привет!", 2)]])],
    });
    const catTwice = json({
      sprites: [sprite("Кот", {}, [[whenFlag(), sayFor("Привет!", 2), wait2, sayFor("Ещё раз!", 2)]]), sprite("Пингвин", {})],
    });
    expect(await grade(vm, penguin, spec)).toMatchObject({ passed: true });
    expect(await grade(vm, catTwice, spec)).toMatchObject({ passed: false });
  });

  it("grades a sprite named by an alias (or another case) as the canonical one", async () => {
    const spec: GradingSpec = {
      aliases: { Дракон: ["Айдаһар"] },
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 40 }] }],
      checks: [
        { kind: "spriteExists", sprite: "Дракон", feedback: fb("name") },
        { kind: "said", scenario: "run", sprite: "Дракон", text: "Ррр!", feedback: fb("said") },
        { kind: "position", scenario: "run", sprite: "Дракон", x: { min: 40 }, feedback: fb("moved") },
      ],
    };
    const named = (name: string) => json({ sprites: [sprite(name, {}, [[whenFlag(), move(50), sayFor("Ррр!", 1)]])] });
    expect(await grade(vm, named("Айдаһар"), spec)).toMatchObject({ passed: true });
    expect(await grade(vm, named("дракон"), spec)).toMatchObject({ passed: true });
    expect(await grade(vm, named("Dragon"), spec)).toMatchObject({ passed: false, firstFailure: { ru: "name" } });
  });

  it("measures touching with the real costumes when the project carries no asset files", async () => {
    // A project.json without its assets loads with the VM's "?" placeholder;
    // touching must still use the cat's and the apple's own boxes.
    const spec: GradingSpec = {
      scenarios: [{ id: "run", steps: [{ op: "flag" }, { op: "frames", count: 300 }] }],
      checks: [{ kind: "position", scenario: "run", sprite: "Кот", x: { min: 18, max: 26 }, feedback: fb("stops at the apple") }],
    };
    const walk = json({
      sprites: [
        sprite("Кот", { x: -180, costumes: [C.cat] }, [[whenFlag(), repeatUntil(touching("Яблоко"), [move(1)])]]),
        sprite("Яблоко", { x: 100, costumes: [C.apple] }),
      ],
    });
    expect(await grade(vm, walk, spec)).toMatchObject({ passed: true });
  });

  // 3.4.3.2 — "организовать управление спрайтом с клавиатуры"
  it("drives a keyboard-controlled sprite", async () => {
    const spec: GradingSpec = {
      scenarios: [{ id: "right", steps: [{ op: "flag" }, { op: "frames", count: 3 }, { op: "keyDown", key: "right arrow" }, { op: "frames", count: 30 }, { op: "keyUp", key: "right arrow" }, { op: "frames", count: 3 }] }],
      checks: [{ kind: "moved", scenario: "right", sprite: "Кот", dx: { min: 20 }, feedback: fb("Стрелка вправо должна двигать кота вправо.") }],
    };
    const hat = json({ sprites: [sprite("Кот", {}, [[whenKey("right arrow"), changeX(10)]])] });
    const loop = json({ sprites: [sprite("Кот", {}, [[whenFlag(), forever([ifThen(keyPressed("right arrow"), [changeX(5)])])]])] });
    const none = json({ sprites: [sprite("Кот", {}, [[whenFlag(), say("Я стою")]])] });
    expect(await grade(vm, hat, spec)).toMatchObject({ passed: true });
    expect(await grade(vm, loop, spec)).toMatchObject({ passed: true });
    expect(await grade(vm, none, spec)).toMatchObject({ passed: false });
  });

  it("refuses something that is not a project", async () => {
    const r = await grade(vm, new Uint8Array([1, 2, 3]), walkWithLoop);
    expect(r).toMatchObject({ ok: false, error: "unreadable_project" });
  });
});
