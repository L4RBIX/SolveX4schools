import { describe, expect, it } from "vitest";
import { runScenario } from "@schools/primary/grader/run";
import { loadVmModule } from "@schools/primary/grader/vm-module";
import {
  changeVar, changeX, forever, ifThen, keyPressed, move, project, repeat, say, sayFor,
  sprite, wait, whenFlag, whenKey, variable, ask, answer, setVar, multiply, penDown, goTo,
  broadcast, whenReceive, playSound, playSoundUntilDone, changeSoundEffect, setSoundEffect, LIBRARY_SOUNDS,
} from "@schools/primary/grader/build-project";

const vm = loadVmModule();
const json = (spec: Parameters<typeof project>[0]) => JSON.stringify(project(spec));

describe("runScenario", () => {
  it("runs a repeat loop one iteration per frame, as the real stage does", async () => {
    const p = json({
      variables: { "шаги": 0 },
      sprites: [sprite("Кот", { x: -100 }, [[whenFlag(), repeat(4, [move(10), changeVar("шаги", 1)])]])],
    });
    const obs = await runScenario(vm, p, {
      id: "loop",
      steps: [{ op: "flag" }, { op: "frames", count: 2 }, { op: "mark", label: "early" }, { op: "frames", count: 10 }],
    });
    const early = obs.snapshots[0].sprites[0];
    expect(early.x).toBeGreaterThan(-100);
    expect(early.x).toBeLessThan(-60);
    expect(obs.final.sprites[0].x).toBe(-60);
    expect(obs.final.stage.variables["шаги"]).toBe(4);
  });

  it("waits out say-for-seconds on stage time, not wall time", async () => {
    const p = json({ sprites: [sprite("Кот", {}, [[whenFlag(), sayFor("Привет", 2), say("Пока")]])] });
    const obs = await runScenario(vm, p, { id: "say", steps: [{ op: "flag" }, { op: "frames", count: 75 }] });
    expect(obs.says.map((s) => s.text)).toEqual(["Привет", "Пока"]);
    const gap = obs.says[1].frame - obs.says[0].frame;
    expect(gap).toBeGreaterThanOrEqual(59);
    expect(gap).toBeLessThanOrEqual(62);
    expect(obs.final.sprites[0].bubble).toEqual({ type: "say", text: "Пока" });
  });

  it("moves a held-key sprite a few steps per frame, not thousands", async () => {
    const p = json({ sprites: [sprite("Кот", {}, [[whenFlag(), forever([ifThen(keyPressed("right arrow"), [changeX(5)])])]])] });
    const obs = await runScenario(vm, p, {
      id: "keys",
      steps: [
        { op: "flag" }, { op: "frames", count: 5 },
        { op: "keyDown", key: "right arrow" }, { op: "frames", count: 10 },
        { op: "keyUp", key: "right arrow" }, { op: "frames", count: 5 },
      ],
    });
    expect(obs.final.sprites[0].x).toBeGreaterThanOrEqual(45);
    expect(obs.final.sprites[0].x).toBeLessThanOrEqual(55);
    expect(obs.stillRunning).toBe(true);
  });

  it("auto-repeats a held key the way an operating system does", async () => {
    const p = json({ sprites: [sprite("Кот", {}, [[whenKey("right arrow"), changeX(10)]])] });
    const tap = await runScenario(vm, p, {
      id: "tap",
      steps: [{ op: "keyDown", key: "right arrow" }, { op: "frames", count: 5 }, { op: "keyUp", key: "right arrow" }, { op: "frames", count: 30 }],
    });
    expect(tap.final.sprites[0].x).toBe(10);
    const hold = await runScenario(vm, p, {
      id: "hold",
      steps: [{ op: "keyDown", key: "right arrow" }, { op: "frames", count: 45 }, { op: "keyUp", key: "right arrow" }],
    });
    // One press, then a repeat every 2 frames from frame 15: 1 + 16 = 17.
    expect(hold.final.sprites[0].x).toBe(170);
  });

  it("starts key hats and keeps a sprite on stage", async () => {
    const p = json({ sprites: [sprite("Кот", {}, [[whenKey("space"), move(1000)]])] });
    const obs = await runScenario(vm, p, {
      id: "fence",
      steps: [{ op: "keyDown", key: "space" }, { op: "frames", count: 3 }, { op: "keyUp", key: "space" }],
    });
    const x = obs.final.sprites[0].x;
    expect(x).toBeGreaterThan(200);
    expect(x).toBeLessThan(300);
  });

  it("answers ask-and-wait from the scenario", async () => {
    const p = json({
      variables: { "скорость": 0 },
      sprites: [sprite("Кот", {}, [[whenFlag(), ask("Скорость?"), setVar("скорость", answer()), say(multiply(variable("скорость"), 3))]])],
    });
    const obs = await runScenario(vm, p, { id: "ask", steps: [{ op: "flag" }, { op: "frames", count: 10 }], answers: [7] });
    expect(obs.questions.map((q) => q.text)).toEqual(["Скорость?"]);
    expect(obs.final.sprites[0].bubble?.text).toBe("21");
  });

  it("delivers a broadcast to every receiver, and back", async () => {
    const p = json({
      sprites: [
        sprite("Кот", {}, [[whenFlag(), say("Привет"), broadcast("собака")], [whenReceive("кот"), say("Ура")]]),
        sprite("Собака", {}, [[whenReceive("собака"), say("Гав"), broadcast("кот")]]),
      ],
    });
    const obs = await runScenario(vm, p, { id: "msg", steps: [{ op: "flag" }, { op: "frames", count: 5 }] });
    expect(obs.says.map((s) => `${s.sprite}:${s.text}`)).toEqual(["Кот:Привет", "Собака:Гав", "Кот:Ура"]);
  });

  it("records each sound with the pitch and pan in force when it started", async () => {
    const p = json({
      sprites: [
        sprite("Кот", { sounds: [LIBRARY_SOUNDS.meow] }, [
          [whenFlag(), setSoundEffect("PAN", -50), repeat(3, [changeSoundEffect("PITCH", 40), playSoundUntilDone("Мяу")]), playSound("Мяу"), playSound("Гав")],
        ]),
      ],
    });
    const obs = await runScenario(vm, p, { id: "snd", steps: [{ op: "flag" }, { op: "frames", count: 10 }] });
    expect(obs.sounds.map((s) => [s.sprite, s.pitch, s.pan])).toEqual([
      ["Кот", 40, -50], ["Кот", 80, -50], ["Кот", 120, -50], ["Кот", 120, -50],
    ]);
  });

  it("records pen strokes", async () => {
    const p = json({
      extensions: ["pen"],
      sprites: [sprite("Кот", {}, [[whenFlag(), goTo(0, 0), penDown(), repeat(4, [move(50), { opcode: "motion_turnright", inputs: { DEGREES: 90 } }])]])],
    });
    const obs = await runScenario(vm, p, { id: "pen", steps: [{ op: "flag" }, { op: "frames", count: 10 }] });
    // Putting the pen down marks a dot; the square is the four real strokes.
    const strokes = obs.pen.filter((s) => s.x0 !== s.x1 || s.y0 !== s.y1);
    expect(strokes).toHaveLength(4);
    expect(obs.final.sprites[0].x).toBeCloseTo(0, 5);
    expect(obs.final.sprites[0].y).toBeCloseTo(0, 5);
  });

  it("does not hang on a loop with nothing visual in it", async () => {
    const p = json({ variables: { n: 0 }, sprites: [sprite("Кот", {}, [[whenFlag(), forever([changeVar("n", 1)])]])] });
    const started = performance.now();
    const obs = await runScenario(vm, p, { id: "spin", steps: [{ op: "flag" }, { op: "frames", count: 30 }] });
    expect(performance.now() - started).toBeLessThan(10_000);
    expect(Number(obs.final.stage.variables.n)).toBeGreaterThan(0);
  });

  it("waits on stage time", async () => {
    const p = json({ sprites: [sprite("Кот", {}, [[whenFlag(), wait(1), move(10)]])] });
    const obs = await runScenario(vm, p, {
      id: "wait",
      steps: [{ op: "flag" }, { op: "frames", count: 25 }, { op: "mark", label: "before" }, { op: "frames", count: 10 }],
    });
    expect(obs.snapshots[0].sprites[0].x).toBe(0);
    expect(obs.final.sprites[0].x).toBe(10);
  });
});
