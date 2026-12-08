import type { Observation, SpriteSnapshot } from "./types";
import type { SpriteStructure } from "./static";

/**
 * What a correct project must do, and what to tell a child when it does not.
 *
 * A check is a single, nameable requirement. Each carries its own feedback,
 * written for a nine-year-old: what to look at, never the answer. A task
 * passes when every check passes, and a failed attempt shows the FIRST failed
 * check only — one thing to fix at a time.
 *
 * Checks never compare against a reference program. Two children can solve
 * "walk to the star in a loop" with `repeat 4 · move 50` or `repeat 2 · move
 * 100`, and both are right; a check says what must be true of the result and
 * of the structure, not which blocks in which order.
 */

/**
 * Russian is required: the pilot class learns in Russian and the KTP is in
 * Russian. Kazakh is added per text when a native speaker has written it; the
 * screen falls back to Russian rather than showing a machine translation.
 */
export type Localized = { ru: string; kk?: string };

/** Inclusive bounds. Either side may be omitted. */
export interface Range {
  min?: number;
  max?: number;
}

interface Base {
  feedback: Localized;
}

export type Check = Base &
  (
    | {
        /**
         * A running script uses this block (any of these blocks) at least
         * `min` (default 1) and at most `max` times; `min: 0, max: 0` forbids it.
         */
        kind: "usesBlock";
        opcode: string | string[];
        sprite?: string;
        min?: number;
        max?: number;
      }
    | {
        /** Some `inner` block sits inside an `outer` C-block (repeat, forever, if…). */
        kind: "blockInside";
        outer: string | string[];
        inner: string | string[];
        sprite?: string;
      }
    | {
        /** The running scripts have at most this many blocks — "use a loop, not copies". */
        kind: "maxBlocks";
        max: number;
        sprite?: string;
      }
    | {
        /** A sprite with this name exists. Learners are told not to rename starter sprites. */
        kind: "spriteExists";
        sprite: string;
      }
    | {
        /**
         * Where the sprite stands at the end (or at mark `at`), and optionally
         * its size (%) and direction (Scratch degrees, -179..180, 90 = right).
         */
        kind: "position";
        scenario: string;
        sprite: string;
        x?: Range;
        y?: Range;
        size?: Range;
        direction?: Range;
        at?: string;
      }
    | {
        /** At some frame of the scenario, the sprite came within `radius` of the point. */
        kind: "reached";
        scenario: string;
        sprite: string;
        x: number;
        y: number;
        radius: number;
      }
    | {
        /** The sprite's x/y changed by this much between the `from` mark (default: start) and the end. */
        kind: "moved";
        scenario: string;
        sprite: string;
        dx?: Range;
        dy?: Range;
        from?: string;
      }
    | {
        /**
         * The sprite said (or thought) one of these. `exact` ignores case,
         * spacing and punctuation; `number` accepts any line containing the
         * number, so "Расстояние: 30 км" answers 30.
         */
        kind: "said";
        scenario: string;
        sprite?: string;
        /** Ignored with `match: "any"`. */
        text: string | string[];
        /** "any": any non-empty line counts — "make the character say something". */
        match?: "exact" | "number" | "any";
        /** Must NOT have been said. */
        absent?: boolean;
        /** Said while the speaker stood here — "say it when you get there", not before. */
        where?: { x?: Range; y?: Range };
      }
    | {
        /** How many separate times the sprite entered a region of the stage. */
        kind: "visits";
        scenario: string;
        sprite: string;
        x?: Range;
        y?: Range;
        min?: number;
        max?: number;
      }
    | {
        /** These lines were said in this order, possibly with others between. */
        kind: "dialogue";
        scenario: string;
        /**
         * Who says what, in order. A line without `sprite` is "someone other
         * than whoever said the line before" — the child picks their own hero.
         */
        /** `text` may list the same line in each language: «Привет!» or «Сәлем!». */
        lines: { sprite?: string; text?: string | string[] }[];
        /**
         * Each matched line starts at least this many frames after the one
         * before — the next speaker waits instead of talking over.
         */
        minGap?: number;
        /** The lines are the FIRST things said, with nothing said before or between them. */
        strict?: boolean;
      }
    | {
        kind: "variable";
        scenario: string;
        name: string;
        equals: number | string;
        /** For a "this sprite only" variable. */
        sprite?: string;
      }
    | {
        /** The backdrop at the end is (or, with `not`, is not) one of these. */
        kind: "backdrop";
        scenario: string;
        name: string | string[];
        not?: boolean;
      }
    | {
        /**
         * How many sprites the project has, not counting those wearing one of
         * `excludeCostumes` (by costume name) — "add a NEW character".
         */
        kind: "spriteCount";
        scenario: string;
        min?: number;
        max?: number;
        excludeCostumes?: string[];
      }
    | { kind: "visible"; scenario: string; sprite: string; visible: boolean }
    | {
        /** Pen strokes of non-zero length. */
        kind: "penStrokes";
        scenario: string;
        min?: number;
        max?: number;
        /** The drawing ends where it started — a closed shape. */
        closed?: boolean;
      }
    | {
        /**
         * Sounds the sprite played, with the effects in force at the time.
         * Counts plays whose pitch/pan fall in range; `rising` also needs the
         * pitch of those plays to go up each time — "meow higher and higher".
         */
        kind: "sounds";
        scenario: string;
        sprite?: string;
        min?: number;
        max?: number;
        pitch?: Range;
        pan?: Range;
        rising?: boolean;
        /** Played while the sprite stood here — "beep when you stop", not at the start. */
        where?: { x?: Range; y?: Range };
      }
  );

export interface CheckResult {
  index: number;
  passed: boolean;
  feedback: Localized;
}

const asList = (v: string | string[]) => (Array.isArray(v) ? v : [v]);
const within = (n: number, r: Range | undefined) =>
  !r || ((r.min === undefined || n >= r.min) && (r.max === undefined || n <= r.max));
const norm = (s: string) =>
  s.toLowerCase().replace(/ё/g, "е").replace(/[!?.,:;«»"'()]/g, " ").replace(/\s+/g, " ").trim();
const numbersIn = (s: string) => (s.replace(",", ".").match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

/** The sprite stood in `where` when the event happened. An event on frame N happened during step N, traced at [N - 1]. */
function placedAt(run: Observation, e: { frame: number; sprite: string }, where?: { x?: Range; y?: Range }) {
  if (!where) return true;
  const at = run.trace[e.sprite]?.[Math.max(0, e.frame - 1)];
  return !!at && within(at[0], where.x) && within(at[1], where.y);
}

function scopedBlocks(structure: SpriteStructure[], sprite?: string) {
  const targets = sprite ? structure.filter((s) => s.name === sprite) : structure;
  return targets.flatMap((t) => t.blocks);
}

function spriteIn(snapshot: { sprites: SpriteSnapshot[] }, name: string): SpriteSnapshot | undefined {
  return snapshot.sprites.find((s) => s.name === name);
}

function evaluate(check: Check, structure: SpriteStructure[], runs: Map<string, Observation>): boolean {
  if (check.kind === "usesBlock") {
    const wanted = asList(check.opcode);
    const n = scopedBlocks(structure, check.sprite).filter((b) => wanted.includes(b.opcode)).length;
    return n >= (check.min ?? 1) && (check.max === undefined || n <= check.max);
  }
  if (check.kind === "blockInside") {
    const outer = asList(check.outer);
    const inner = asList(check.inner);
    return scopedBlocks(structure, check.sprite).some(
      (b) => inner.includes(b.opcode) && b.enclosedBy.some((o) => outer.includes(o)),
    );
  }
  if (check.kind === "maxBlocks") {
    return scopedBlocks(structure, check.sprite).length <= check.max;
  }
  if (check.kind === "spriteExists") {
    return structure.some((s) => !s.isStage && s.name === check.sprite);
  }

  const run = runs.get(check.scenario);
  if (!run) throw new Error(`check refers to unknown scenario "${check.scenario}"`);

  switch (check.kind) {
    case "position": {
      const snap = check.at ? run.snapshots.find((s) => s.label === check.at) : run.final;
      if (!snap) throw new Error(`check refers to unknown mark "${check.at}"`);
      const s = spriteIn(snap, check.sprite);
      return !!s && within(s.x, check.x) && within(s.y, check.y) && within(s.size, check.size) && within(s.direction, check.direction);
    }
    case "reached": {
      const trace = run.trace[check.sprite] ?? [];
      return trace.some(([x, y]) => Math.hypot(x - check.x, y - check.y) <= check.radius);
    }
    case "moved": {
      const end = spriteIn(run.final, check.sprite);
      const fromSnap = check.from ? run.snapshots.find((s) => s.label === check.from) : run.snapshots.find((s) => s.label === "start");
      const start = fromSnap ? spriteIn(fromSnap, check.sprite) : undefined;
      if (!end || !start) return false;
      return within(end.x - start.x, check.dx) && within(end.y - start.y, check.dy);
    }
    case "said": {
      const texts = asList(check.text);
      const matches = (said: string) =>
        check.match === "any"
          ? norm(said).length > 0
          : check.match === "number"
            ? texts.some((t) => numbersIn(said).includes(Number(t)))
            : texts.map(norm).includes(norm(said));
      const found = run.says.some(
        (s) => (!check.sprite || s.sprite === check.sprite) && matches(s.text) && placedAt(run, s, check.where),
      );
      return check.absent ? !found : found;
    }
    case "visits": {
      let visits = 0;
      let inside = false;
      for (const [x, y] of run.trace[check.sprite] ?? []) {
        const now = within(x, check.x) && within(y, check.y);
        if (now && !inside) visits++;
        inside = now;
      }
      return (check.min === undefined || visits >= check.min) && (check.max === undefined || visits <= check.max);
    }
    case "dialogue": {
      let i = 0;
      let last = -Infinity;
      let lastSprite: string | null = null;
      const fits = (said: (typeof run.says)[number], line: { sprite?: string; text?: string | string[] }) =>
        (line.sprite === undefined ? said.sprite !== lastSprite : said.sprite === line.sprite) &&
        (line.text === undefined || asList(line.text).some((t) => norm(said.text) === norm(t)));
      for (const [k, said] of run.says.entries()) {
        const line = check.lines[i];
        if (!line) break;
        if (!fits(said, line)) {
          // Two sprites starting to speak in the same frame is a tie, not
          // "someone spoke first": the order the VM logged them is arbitrary.
          const tie = run.says.slice(k + 1).some((o) => o.frame === said.frame && fits(o, line));
          if (check.strict && !tie) return false;
          continue;
        }
        if (check.minGap !== undefined && said.frame - last < check.minGap) continue;
        last = said.frame;
        lastSprite = said.sprite;
        i++;
      }
      return i === check.lines.length;
    }
    case "variable": {
      const scope = check.sprite ? spriteIn(run.final, check.sprite)?.variables : run.final.stage.variables;
      const value = scope?.[check.name];
      if (value === undefined) return false;
      return typeof check.equals === "number" ? Number(value) === check.equals : norm(String(value)) === norm(check.equals);
    }
    case "backdrop": {
      const hit = asList(check.name).map(norm).includes(norm(run.final.stage.backdrop));
      return check.not ? !hit : hit;
    }
    case "spriteCount": {
      const excluded = (check.excludeCostumes ?? []).map(norm);
      const n = run.final.sprites.filter((s) => !excluded.includes(norm(s.costume))).length;
      return (check.min === undefined || n >= check.min) && (check.max === undefined || n <= check.max);
    }
    case "visible":
      return spriteIn(run.final, check.sprite)?.visible === check.visible;
    case "penStrokes": {
      const strokes = run.pen.filter((s) => s.x0 !== s.x1 || s.y0 !== s.y1);
      if (check.min !== undefined && strokes.length < check.min) return false;
      if (check.max !== undefined && strokes.length > check.max) return false;
      if (check.closed) {
        if (strokes.length === 0) return false;
        const first = strokes[0];
        const last = strokes[strokes.length - 1];
        return Math.hypot(last.x1 - first.x0, last.y1 - first.y0) <= 1;
      }
      return true;
    }
    case "sounds": {
      const plays = run.sounds.filter(
        (p) =>
          (!check.sprite || p.sprite === check.sprite) &&
          within(p.pitch, check.pitch) &&
          within(p.pan, check.pan) &&
          placedAt(run, p, check.where),
      );
      if (plays.length < (check.min ?? 1)) return false;
      if (check.max !== undefined && plays.length > check.max) return false;
      return !check.rising || plays.every((p, i) => i === 0 || p.pitch > plays[i - 1].pitch);
    }
    default: {
      /* A grader older than the content (a stale worker bundle) must fail
         loudly, not mark a correct child wrong. */
      const unknown: never = check;
      throw new Error(`unknown check kind "${(unknown as { kind: string }).kind}"`);
    }
  }
}

export function evaluateChecks(
  checks: Check[],
  structure: SpriteStructure[],
  runs: Map<string, Observation>,
): CheckResult[] {
  return checks.map((check, index) => ({
    index,
    passed: evaluate(check, structure, runs),
    feedback: check.feedback,
  }));
}
