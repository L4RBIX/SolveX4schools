import { FakeClock } from "./clock";
import { HeadlessRenderer, type PenSegment } from "./headless-renderer";
import type { Observation, Scenario, ScratchKey, SpriteSnapshot, StageSnapshot } from "./types";

/**
 * Run one scenario against a learner's project and record what happened.
 *
 * This is the dynamic half of grading: it presses the green flag, holds keys,
 * clicks sprites and answers questions the way a scenario says, for a fixed
 * number of frames, and returns an `Observation` — positions, speech, pen
 * strokes, variables. Deciding whether that observation is correct is not
 * done here; see `checks.ts`.
 *
 * MUST run in a process that does nothing else: it replaces `Date.now` and
 * the timer globals for the duration of the run (see `clock.ts`). The worker
 * in `worker.ts` is that process.
 */

/** The VM bundle's surface, as far as this file uses it. */
export interface VmModule {
  VirtualMachine: new () => Vm;
  ScratchStorage: new () => unknown;
}

interface Vm {
  runtime: Runtime;
  attachStorage(storage: unknown): void;
  attachRenderer(renderer: unknown): void;
  loadProject(input: ArrayBuffer | Uint8Array | string): Promise<void>;
  greenFlag(): void;
  stopAll(): void;
  postIOData(device: string, data: Record<string, unknown>): void;
}

interface Runtime {
  targets: Target[];
  executableTargets: Target[];
  renderer: unknown;
  currentStepTime: number | null;
  _step(): void;
  on(event: string, listener: (...args: never[]) => void): void;
  emit(event: string, ...args: unknown[]): void;
  getTargetForStage(): Target;
  threads: unknown[];
}

interface Variable {
  name: string;
  type: string;
  value: unknown;
}

interface Target {
  isStage: boolean;
  isOriginal: boolean;
  drawableID?: number;
  x: number;
  y: number;
  direction: number;
  size: number;
  visible: boolean;
  rotationStyle: string;
  currentCostume: number;
  variables: Record<string, Variable>;
  sprite: { name: string };
  getName(): string;
  getCostumes(): { name: string; dataFormat: string; rotationCenterX: number; rotationCenterY: number }[];
  getCustomState(key: string): { type?: string; text?: string } | undefined;
}

/** DOM key names, which is what the VM's keyboard device expects. */
const DOM_KEY: Record<string, string> = {
  space: " ",
  "left arrow": "ArrowLeft",
  "right arrow": "ArrowRight",
  "up arrow": "ArrowUp",
  "down arrow": "ArrowDown",
  enter: "Enter",
};

function domKey(key: ScratchKey): string {
  return DOM_KEY[key] ?? key;
}

/**
 * Keyboard auto-repeat while a key is held, as an operating system does it:
 * a first delay, then a steady rate. "When key pressed" hats fire on every
 * repeat, so a held arrow keeps a hat-driven sprite moving exactly as it does
 * for a child at a real keyboard.
 */
const KEY_REPEAT_DELAY_FRAMES = 15; // 500 ms
const KEY_REPEAT_EVERY_FRAMES = 2; // ~67 ms

/** Hard ceiling regardless of what a scenario asks for: 60 seconds of stage time. */
export const MAX_FRAMES = 1800;

/**
 * Most speech, sounds or questions one run records. A block that says
 * something in a "run without screen refresh" loop emits tens of thousands of
 * events per frame; recorded without a cap, a few hundred frames of that fill
 * the worker's heap. Real tasks record a handful. Past the cap the run goes on
 * and the observation is marked `truncated`.
 */
export const MAX_EVENTS = 5_000;

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function variablesOf(target: Target): { variables: Record<string, unknown>; lists: Record<string, unknown[]> } {
  const variables: Record<string, unknown> = {};
  const lists: Record<string, unknown[]> = {};
  for (const v of Object.values(target.variables)) {
    if (v.type === "list") lists[v.name] = Array.isArray(v.value) ? [...v.value] : [];
    else if (v.type === "" || v.type === undefined) variables[v.name] = v.value;
  }
  return { variables, lists };
}

function snapshotSprite(target: Target): SpriteSnapshot {
  const costume = target.getCostumes()[target.currentCostume];
  const bubble = target.getCustomState("Scratch.looks");
  const { variables, lists } = variablesOf(target);
  return {
    name: target.getName(),
    x: round(target.x),
    y: round(target.y),
    direction: round(target.direction),
    size: round(target.size),
    visible: target.visible,
    costume: costume?.name ?? "",
    costumeIndex: target.currentCostume,
    bubble: bubble && bubble.text ? { type: bubble.type === "think" ? "think" : "say", text: String(bubble.text) } : null,
    variables,
    lists,
  };
}

function snapshot(runtime: Runtime, frame: number): { frame: number; stage: StageSnapshot; sprites: SpriteSnapshot[] } {
  const stage = runtime.getTargetForStage();
  const { variables, lists } = variablesOf(stage);
  const sprites = runtime.executableTargets.filter((t) => !t.isStage && t.isOriginal).map(snapshotSprite);
  const clones: Record<string, number> = {};
  for (const t of runtime.targets) {
    if (!t.isStage && !t.isOriginal) clones[t.sprite.name] = (clones[t.sprite.name] ?? 0) + 1;
  }
  return {
    frame,
    stage: {
      backdrop: stage.getCostumes()[stage.currentCostume]?.name ?? "",
      variables,
      lists,
      clones,
    },
    sprites,
  };
}

export async function runScenario(
  mod: VmModule,
  /** An .sb3 file, or the text of a project.json. */
  project: Uint8Array | string,
  scenario: Scenario,
): Promise<Observation> {
  const vm = new mod.VirtualMachine();
  vm.attachStorage(new mod.ScratchStorage());
  // Attached before loading, so every target and costume is created against
  // it. The fork's costume loader sees `renderer.headless` and reads bitmap
  // sizes from their bytes instead of decoding them onto a canvas.
  const renderer = new HeadlessRenderer(vm.runtime);
  vm.attachRenderer(renderer);
  await vm.loadProject(project);
  const runtime = vm.runtime;

  const says: Observation["says"] = [];
  const questions: Observation["questions"] = [];
  const answers = [...(scenario.answers ?? [])];
  const trace: Record<string, [number, number][]> = {};
  let frame = 0;
  /** Held key → the frame it went down on. */
  const held = new Map<string, number>();
  let pendingAnswer: string | null = null;
  let truncated = false;

  runtime.on("SAY", ((target: Target, type: string, text: unknown) => {
    if (text === "" || text === null || text === undefined) return;
    if (says.length >= MAX_EVENTS) return void (truncated = true);
    says.push({ frame, sprite: target.getName(), type: type === "think" ? "think" : "say", text: String(text).slice(0, 1000) });
  }) as never);
  // The grader has no audio engine, so a sound "plays" in zero time; record
  // what was played and how it would have sounded.
  const sounds: Observation["sounds"] = [];
  const primitives = (runtime as unknown as { _primitives: Record<string, (args: Record<string, unknown>, util: { target: Target }) => unknown> })._primitives;
  for (const opcode of ["sound_play", "sound_playuntildone"]) {
    const original = primitives[opcode];
    if (!original) continue;
    primitives[opcode] = (args, util) => {
      // The VM plays a sound by name, or by 1-based number; anything else is silence.
      const bank = (util.target as unknown as { sprite: { sounds: { name: string }[] } }).sprite.sounds;
      const menu = String(args.SOUND_MENU ?? "");
      const n = parseInt(menu, 10);
      const found =
        bank.find((snd) => snd.name === menu) ??
        (bank.length > 0 && !Number.isNaN(n) ? bank[(((n - 1) % bank.length) + bank.length) % bank.length] : undefined);
      if (!found) return original(args, util);
      const state = (util.target as unknown as { getCustomState(key: string): { effects?: { pitch?: number; pan?: number } } | undefined })
        .getCustomState("Scratch.sound");
      if (sounds.length < MAX_EVENTS) sounds.push({
        frame,
        sprite: util.target.getName(),
        sound: found.name,
        pitch: state?.effects?.pitch ?? 0,
        pan: state?.effects?.pan ?? 0,
      });
      return original(args, util);
    };
  }
  runtime.on("QUESTION", ((question: unknown) => {
    if (question === null) return;
    // A sprite's question is shown in its speech bubble and the prompt itself
    // is empty; the stage's question is in the prompt. Record what was asked.
    const asked = String(question) || (says.length > 0 && says[says.length - 1].frame === frame ? says[says.length - 1].text : "");
    if (questions.length < MAX_EVENTS) questions.push({ frame, text: asked.slice(0, 1000) });
    // Answered on the next frame, the earliest a person could type.
    pendingAnswer = answers.length > 0 ? String(answers.shift()) : "";
  }) as never);

  const snapshots: Observation["snapshots"] = [];
  const clock = new FakeClock();
  const restore = clock.install();
  runtime.currentStepTime = 1000 / 30;
  const limit = Math.min(scenario.maxFrames ?? MAX_FRAMES, MAX_FRAMES);

  const stepFrame = async () => {
    frame++;
    clock.advanceToFrame(frame);
    if (pendingAnswer !== null) {
      const answer = pendingAnswer;
      pendingAnswer = null;
      runtime.emit("ANSWER", answer);
    }
    for (const [key, since] of held) {
      const age = frame - since;
      if (age >= KEY_REPEAT_DELAY_FRAMES && (age - KEY_REPEAT_DELAY_FRAMES) % KEY_REPEAT_EVERY_FRAMES === 0) {
        vm.postIOData("keyboard", { key, isDown: true });
      }
    }
    runtime._step();
    for (const t of runtime.executableTargets) {
      if (t.isStage || !t.isOriginal) continue;
      (trace[t.getName()] ??= []).push([round(t.x), round(t.y)]);
    }
    // Promise-returning blocks resume in a microtask; let them.
    await new Promise<void>((resolve) => setImmediate(resolve));
  };

  try {
    for (const step of scenario.steps) {
      if (frame >= limit) {
        truncated = true;
        break;
      }
      switch (step.op) {
        case "flag":
          vm.greenFlag();
          break;
        case "keyDown":
          held.set(domKey(step.key), frame);
          vm.postIOData("keyboard", { key: domKey(step.key), isDown: true });
          break;
        case "keyUp":
          held.delete(domKey(step.key));
          vm.postIOData("keyboard", { key: domKey(step.key), isDown: false });
          break;
        case "click": {
          const target = runtime.executableTargets.find((t) => !t.isStage && t.getName() === step.sprite);
          if (target) {
            const at = { x: target.x + 240, y: 180 - target.y, canvasWidth: 480, canvasHeight: 360 };
            vm.postIOData("mouse", { ...at, isDown: true });
            await stepFrame();
            vm.postIOData("mouse", { ...at, isDown: false });
          }
          break;
        }
        case "frames":
          for (let i = 0; i < step.count && frame < limit; i++) await stepFrame();
          if (frame >= limit && step.count > 0) truncated = true;
          break;
        case "mark":
          snapshots.push({ label: step.label, ...snapshot(runtime, frame) });
          break;
      }
    }
    const final = snapshot(runtime, frame);
    return {
      scenarioId: scenario.id,
      frames: frame,
      truncated,
      final,
      snapshots,
      says,
      questions,
      sounds,
      pen: renderer.pen.map((s: PenSegment) => ({ ...s })),
      penClears: renderer.penClears,
      trace,
      stillRunning: runtime.threads.length > 0,
    };
  } finally {
    restore();
    vm.stopAll();
  }
}
