/**
 * Scratch projects written as code.
 *
 * A task needs a starter project and a reference solution, and the reference
 * solution must pass the task's own checks — in CI, on every change, or a task
 * can ship that marks a correct child wrong. Writing both as code is what
 * makes that test possible: a reviewer reads the solution in the diff, and the
 * test grades it.
 *
 *   project({
 *     sprites: [
 *       sprite("Кот", { x: -150 }, [
 *         [whenFlag(), repeat(4, [move(10)]), say("Готово!")],
 *       ]),
 *     ],
 *   })
 *
 * Costumes reference Scratch library assets by md5. The editor fetches them
 * from the library; the grader needs only their size, which it takes from
 * `LIBRARY_SIZES` in costume-size.ts when the project carries no bytes.
 */

import { OWN_ART, type ArtKey } from "./own-art";

/* ------------------------------------------------------------- the shapes */

type Input = [number, unknown] | [number, unknown, unknown];

interface BlockJson {
  opcode: string;
  next: string | null;
  parent: string | null;
  inputs: Record<string, Input>;
  fields: Record<string, [unknown, unknown?]>;
  shadow: boolean;
  topLevel: boolean;
  x?: number;
  y?: number;
  mutation?: Record<string, unknown>;
}

/** A block before ids are assigned. `inputs` hold values, nested blocks or stacks. */
export interface Block {
  opcode: string;
  inputs?: Record<string, Value | Block | Block[]>;
  fields?: Record<string, string>;
  /** Shadow blocks are menus; set by the menu helpers, never by authors. */
  shadow?: boolean;
  mutation?: Record<string, unknown>;
}

type Value = string | number;

export interface CostumeRef {
  name: string;
  md5: string;
  dataFormat: "svg" | "png";
  rotationCenterX: number;
  rotationCenterY: number;
  bitmapResolution?: number;
}

/** Library costumes the starter projects use, with their stage sizes. */
export const LIBRARY_COSTUMES = {
  cat: {
    name: "costume1",
    md5: "bcf454acf82e4504149f7ffe07081dbc",
    dataFormat: "svg",
    rotationCenterX: 48,
    rotationCenterY: 50,
  },
  backdrop: {
    name: "backdrop1",
    md5: "cd21514d0531fdffb22204e0ec5ed84a",
    dataFormat: "svg",
    rotationCenterX: 240,
    rotationCenterY: 180,
  },
  star: { name: "Star", md5: "551629f2a64c1f3703e57aaa133effa6", dataFormat: "svg", rotationCenterX: 22, rotationCenterY: 23 },
  apple: { name: "Apple", md5: "3826a4091a33e4d26f87a2fac7cf796b", dataFormat: "svg", rotationCenterX: 31, rotationCenterY: 31 },
  dog: { name: "Dog2-a", md5: "66b435d333f34d02d5ae49a598bcc5b3", dataFormat: "svg", rotationCenterX: 75, rotationCenterY: 75 },
  ball: { name: "Ball-a", md5: "3c6241985b581284ec191f9d1deffde8", dataFormat: "svg", rotationCenterX: 22, rotationCenterY: 22 },
  penguin: { name: "Penguin2-a", md5: "428772307d90f4b347d6cc3c0d8e76ef", dataFormat: "svg", rotationCenterX: 54, rotationCenterY: 61 },
  gift: { name: "Gift-a", md5: "0fdd104de718c5fc4a65da429468bdbd", dataFormat: "svg", rotationCenterX: 33, rotationCenterY: 25 },
  blueSky: { name: "Blue Sky", md5: "e7c147730f19d284bcd7b3f00af19bb6", dataFormat: "svg", rotationCenterX: 240, rotationCenterY: 180 },
  woods: { name: "Woods", md5: "f3eb165d6f3fd23370f97079f2e631bf", dataFormat: "svg", rotationCenterX: 240, rotationCenterY: 180 },
} satisfies Record<string, CostumeRef>;

/** One of SolveX's own costumes (schools/primary/art), centred. */
export function art(key: ArtKey, name: string = key): CostumeRef {
  const a = OWN_ART[key];
  return { name, md5: a.md5, dataFormat: "svg", rotationCenterX: a.width / 2, rotationCenterY: a.height / 2 };
}

export interface SoundRef {
  name: string;
  md5: string;
  dataFormat: "wav" | "mp3";
  rate: number;
  sampleCount: number;
}

/** Library sounds the lessons use. */
export const LIBRARY_SOUNDS = {
  meow: { name: "Мяу", md5: "83c36d806dc92327b9e7049a565c6bff", dataFormat: "wav", rate: 44100, sampleCount: 37376 },
  beep: { name: "Бип", md5: "28c76b6bebd04be1383fe9ba4933d263", dataFormat: "wav", rate: 44100, sampleCount: 38144 },
  bark: { name: "Гав", md5: "b15adefc3c12f758b6dc6a045362532f", dataFormat: "wav", rate: 44100, sampleCount: 7344 },
} satisfies Record<string, SoundRef>;

export interface SpriteSpec {
  name: string;
  x?: number;
  y?: number;
  direction?: number;
  size?: number;
  visible?: boolean;
  rotationStyle?: "all around" | "left-right" | "don't rotate";
  costumes?: CostumeRef[];
  sounds?: SoundRef[];
  /** "For this sprite only". */
  variables?: Record<string, Value>;
  scripts?: Block[][];
}

export interface ProjectSpec {
  sprites: SpriteSpec[];
  backdrops?: CostumeRef[];
  /** "For all sprites". */
  variables?: Record<string, Value>;
  stageScripts?: Block[][];
  extensions?: string[];
}

export function sprite(name: string, props: Omit<SpriteSpec, "name" | "scripts"> = {}, scripts: Block[][] = []): SpriteSpec {
  return { name, ...props, scripts };
}

/* --------------------------------------------------------- serialisation */

interface Ctx {
  blocks: Record<string, BlockJson>;
  nextId: number;
  /** name → [id, scope] for every variable visible to the sprite being built. */
  variables: Map<string, string>;
  /** message name → broadcast id, shared by every target (they live on the stage). */
  broadcasts: Map<string, string>;
}

function id(ctx: Ctx): string {
  return `b${ctx.nextId++}`;
}

function isBlock(v: unknown): v is Block {
  return typeof v === "object" && v !== null && !Array.isArray(v) && "opcode" in v;
}

/** Colour inputs: Scratch stores "#rrggbb" as a colour-picker literal (type 9). */
const COLOR_INPUTS = new Set(["COLOR", "COLOR2"]);

/** Inputs whose literal is text rather than a number. */
const TEXT_INPUTS = new Set(["MESSAGE", "STRING1", "STRING2", "STRING", "QUESTION", "VALUE", "OPERAND1", "OPERAND2"]);

function literal(name: string, value: Value): Input {
  if (COLOR_INPUTS.has(name)) return [1, [9, String(value)]];
  if (TEXT_INPUTS.has(name) || typeof value === "string" && Number.isNaN(Number(value))) {
    return [1, [10, String(value)]];
  }
  return [1, [4, String(value)]];
}

function emit(ctx: Ctx, block: Block, parent: string | null): string {
  const me = id(ctx);
  const json: BlockJson = {
    opcode: block.opcode,
    next: null,
    parent,
    inputs: {},
    fields: {},
    shadow: block.shadow ?? false,
    topLevel: false,
    ...(block.mutation ? { mutation: { tagName: "mutation", children: [], ...block.mutation } } : {}),
  };
  ctx.blocks[me] = json;

  for (const [name, value] of Object.entries(block.fields ?? {})) {
    if (name === "VARIABLE") {
      const varId = ctx.variables.get(value);
      if (!varId) throw new Error(`build-project: variable "${value}" is not declared`);
      json.fields[name] = [value, varId];
    } else if (name === "BROADCAST_OPTION") {
      let id = ctx.broadcasts.get(value);
      if (!id) ctx.broadcasts.set(value, (id = `b${ctx.broadcasts.size + 1}`));
      json.fields[name] = [value, id];
    } else {
      json.fields[name] = [value, null];
    }
  }

  for (const [name, value] of Object.entries(block.inputs ?? {})) {
    if (Array.isArray(value)) {
      json.inputs[name] = [2, emitStack(ctx, value, me)];
    } else if (isBlock(value)) {
      const child = emit(ctx, value, me);
      json.inputs[name] = value.shadow ? [1, child] : [3, child, [10, ""]];
    } else {
      json.inputs[name] = literal(name, value);
    }
  }
  return me;
}

function emitStack(ctx: Ctx, stack: Block[], parent: string | null): string | null {
  let first: string | null = null;
  let prev: string | null = null;
  for (const block of stack) {
    const me = emit(ctx, block, prev ?? parent);
    if (prev) ctx.blocks[prev].next = me;
    else first = me;
    prev = me;
  }
  return first;
}

function costumeJson(c: CostumeRef) {
  return {
    name: c.name,
    assetId: c.md5,
    md5ext: `${c.md5}.${c.dataFormat}`,
    dataFormat: c.dataFormat,
    rotationCenterX: c.rotationCenterX,
    rotationCenterY: c.rotationCenterY,
    ...(c.bitmapResolution ? { bitmapResolution: c.bitmapResolution } : {}),
  };
}

function scriptsJson(ctx: Ctx, scripts: Block[][]) {
  scripts.forEach((stack, i) => {
    const top = emitStack(ctx, stack, null);
    if (top) {
      ctx.blocks[top].topLevel = true;
      ctx.blocks[top].x = 40;
      ctx.blocks[top].y = 40 + i * 200;
    }
  });
}

/** The project.json of a Scratch 3 project. */
export function project(spec: ProjectSpec): Record<string, unknown> {
  let nextVar = 1;
  const globals = new Map<string, string>();
  const stageVariables: Record<string, [string, Value]> = {};
  for (const [name, value] of Object.entries(spec.variables ?? {})) {
    const varId = `v${nextVar++}`;
    globals.set(name, varId);
    stageVariables[varId] = [name, value];
  }

  let nextId = 1;
  const broadcasts = new Map<string, string>();
  const stageCtx: Ctx = { blocks: {}, nextId, variables: new Map(globals), broadcasts };
  scriptsJson(stageCtx, spec.stageScripts ?? []);
  nextId = stageCtx.nextId;

  const stage = {
    isStage: true,
    name: "Stage",
    variables: stageVariables,
    lists: {},
    broadcasts: {} as Record<string, string>,
    blocks: stageCtx.blocks,
    comments: {},
    currentCostume: 0,
    costumes: (spec.backdrops ?? [LIBRARY_COSTUMES.backdrop]).map(costumeJson),
    sounds: [],
    volume: 100,
    layerOrder: 0,
    tempo: 60,
    videoTransparency: 50,
    videoState: "on",
    textToSpeechLanguage: null,
  };

  const sprites = spec.sprites.map((s, index) => {
    const locals: Record<string, [string, Value]> = {};
    const visible = new Map(globals);
    for (const [name, value] of Object.entries(s.variables ?? {})) {
      const varId = `v${nextVar++}`;
      visible.set(name, varId);
      locals[varId] = [name, value];
    }
    const ctx: Ctx = { blocks: {}, nextId, variables: visible, broadcasts };
    scriptsJson(ctx, s.scripts ?? []);
    nextId = ctx.nextId;
    return {
      isStage: false,
      name: s.name,
      variables: locals,
      lists: {},
      broadcasts: {},
      blocks: ctx.blocks,
      comments: {},
      currentCostume: 0,
      costumes: (s.costumes ?? [LIBRARY_COSTUMES.cat]).map(costumeJson),
      sounds: (s.sounds ?? []).map((snd) => ({
        name: snd.name,
        assetId: snd.md5,
        md5ext: `${snd.md5}.${snd.dataFormat}`,
        dataFormat: snd.dataFormat,
        rate: snd.rate,
        sampleCount: snd.sampleCount,
      })),
      volume: 100,
      layerOrder: index + 1,
      visible: s.visible ?? true,
      x: s.x ?? 0,
      y: s.y ?? 0,
      size: s.size ?? 100,
      direction: s.direction ?? 90,
      draggable: false,
      rotationStyle: s.rotationStyle ?? "all around",
    };
  });

  for (const [name, id] of broadcasts) stage.broadcasts[id] = name;

  return {
    targets: [stage, ...sprites],
    monitors: [],
    extensions: spec.extensions ?? [],
    meta: { semver: "3.0.0", vm: "0.2.0", agent: "SolveX build-project" },
  };
}

/* ---------------------------------------------------------------- blocks */

const b = (opcode: string, inputs?: Block["inputs"], fields?: Block["fields"]): Block => ({ opcode, inputs, fields });
const menu = (opcode: string, field: string, value: string): Block => ({ opcode, fields: { [field]: value }, shadow: true });

// Events
export const whenFlag = () => b("event_whenflagclicked");
export const whenKey = (key: string) => b("event_whenkeypressed", undefined, { KEY_OPTION: key });
export const whenClicked = () => b("event_whenthisspriteclicked");
export const whenReceive = (message: string) => b("event_whenbroadcastreceived", undefined, { BROADCAST_OPTION: message });
export const broadcast = (message: string) =>
  b("event_broadcast", { BROADCAST_INPUT: { opcode: "event_broadcast_menu", fields: { BROADCAST_OPTION: message }, shadow: true } });

// Motion
export const move = (steps: Value | Block) => b("motion_movesteps", { STEPS: steps });
export const turnRight = (deg: Value | Block) => b("motion_turnright", { DEGREES: deg });
export const turnLeft = (deg: Value | Block) => b("motion_turnleft", { DEGREES: deg });
export const goTo = (x: Value | Block, y: Value | Block) => b("motion_gotoxy", { X: x, Y: y });
export const glide = (secs: Value | Block, x: Value | Block, y: Value | Block) => b("motion_glidesecstoxy", { SECS: secs, X: x, Y: y });
export const changeX = (dx: Value | Block) => b("motion_changexby", { DX: dx });
export const changeY = (dy: Value | Block) => b("motion_changeyby", { DY: dy });
export const setX = (x: Value | Block) => b("motion_setx", { X: x });
export const setY = (y: Value | Block) => b("motion_sety", { Y: y });
export const pointIn = (dir: Value | Block) => b("motion_pointindirection", { DIRECTION: dir });
export const bounceOnEdge = () => b("motion_ifonedgebounce");

// Looks
export const say = (text: Value | Block) => b("looks_say", { MESSAGE: text });
export const sayFor = (text: Value | Block, secs: Value | Block) => b("looks_sayforsecs", { MESSAGE: text, SECS: secs });
export const think = (text: Value | Block) => b("looks_think", { MESSAGE: text });
export const nextCostume = () => b("looks_nextcostume");
export const switchCostume = (name: string) =>
  b("looks_switchcostumeto", { COSTUME: menu("looks_costume", "COSTUME", name) });
export const setSize = (to: Value | Block) => b("looks_setsizeto", { SIZE: to });
export const show = () => b("looks_show");
export const hide = () => b("looks_hide");
export const changeSize = (by: Value | Block) => b("looks_changesizeby", { CHANGE: by });
export const switchBackdrop = (name: string) =>
  b("looks_switchbackdropto", { BACKDROP: menu("looks_backdrops", "BACKDROP", name) });

// Control
export const wait = (secs: Value | Block) => b("control_wait", { DURATION: secs });
export const repeat = (times: Value | Block, body: Block[]) => b("control_repeat", { TIMES: times, SUBSTACK: body });
export const forever = (body: Block[]) => b("control_forever", { SUBSTACK: body });
export const ifThen = (condition: Block, body: Block[]) => b("control_if", { CONDITION: condition, SUBSTACK: body });
export const ifElse = (condition: Block, then: Block[], otherwise: Block[]) =>
  b("control_if_else", { CONDITION: condition, SUBSTACK: then, SUBSTACK2: otherwise });
export const repeatUntil = (condition: Block, body: Block[]) => b("control_repeat_until", { CONDITION: condition, SUBSTACK: body });
export const waitUntil = (condition: Block) => b("control_wait_until", { CONDITION: condition });
export const stopAll = (): Block => ({ opcode: "control_stop", fields: { STOP_OPTION: "all" }, mutation: { hasnext: "false" } });

// Sensing
export const keyPressed = (key: string) =>
  b("sensing_keypressed", { KEY_OPTION: menu("sensing_keyoptions", "KEY_OPTION", key) });
export const touching = (object: string) =>
  b("sensing_touchingobject", { TOUCHINGOBJECTMENU: menu("sensing_touchingobjectmenu", "TOUCHINGOBJECTMENU", object) });
export const ask = (question: Value | Block) => b("sensing_askandwait", { QUESTION: question });
export const answer = () => b("sensing_answer");
export const xPosition = () => b("motion_xposition");
export const yPosition = () => b("motion_yposition");
export const distanceTo = (object: string) =>
  b("sensing_distanceto", { DISTANCETOMENU: menu("sensing_distancetomenu", "DISTANCETOMENU", object) });
/** `color` as "#rrggbb". */
export const touchingColor = (color: string) => b("sensing_touchingcolor", { COLOR: color });

// Sound
const soundMenu = (name: string) => menu("sound_sounds_menu", "SOUND_MENU", name);
export const playSound = (name: string) => b("sound_play", { SOUND_MENU: soundMenu(name) });
export const playSoundUntilDone = (name: string) => b("sound_playuntildone", { SOUND_MENU: soundMenu(name) });
/** effect: "PITCH" | "PAN". */
export const setSoundEffect = (effect: "PITCH" | "PAN", value: Value | Block) =>
  b("sound_seteffectto", { VALUE: value }, { EFFECT: effect });
export const changeSoundEffect = (effect: "PITCH" | "PAN", by: Value | Block) =>
  b("sound_changeeffectby", { VALUE: by }, { EFFECT: effect });
export const clearSoundEffects = () => b("sound_cleareffects");
export const setVolume = (to: Value | Block) => b("sound_setvolumeto", { VOLUME: to });

// Operators
export const add = (a: Value | Block, c: Value | Block) => b("operator_add", { NUM1: a, NUM2: c });
export const subtract = (a: Value | Block, c: Value | Block) => b("operator_subtract", { NUM1: a, NUM2: c });
export const multiply = (a: Value | Block, c: Value | Block) => b("operator_multiply", { NUM1: a, NUM2: c });
export const divide = (a: Value | Block, c: Value | Block) => b("operator_divide", { NUM1: a, NUM2: c });
export const gt = (a: Value | Block, c: Value | Block) => b("operator_gt", { OPERAND1: a, OPERAND2: c });
export const lt = (a: Value | Block, c: Value | Block) => b("operator_lt", { OPERAND1: a, OPERAND2: c });
export const equals = (a: Value | Block, c: Value | Block) => b("operator_equals", { OPERAND1: a, OPERAND2: c });
export const join = (a: Value | Block, c: Value | Block) => b("operator_join", { STRING1: a, STRING2: c });

// Variables
export const variable = (name: string) => b("data_variable", undefined, { VARIABLE: name });
export const setVar = (name: string, value: Value | Block) => b("data_setvariableto", { VALUE: value }, { VARIABLE: name });
export const changeVar = (name: string, by: Value | Block) => b("data_changevariableby", { VALUE: by }, { VARIABLE: name });

// Pen
export const penDown = () => b("pen_penDown");
export const penUp = () => b("pen_penUp");
export const penClear = () => b("pen_clear");
