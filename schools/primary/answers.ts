import type { ChoiceTask, Localized, MatchTask, OrderTask } from "./content/types";

/**
 * Checking the answers that need no Scratch: pure, so the route and the tests
 * run the same function. The correct answer never leaves the server — the
 * client sends what the child chose and gets back passed / the hint.
 */

export interface AnswerVerdict {
  passed: boolean;
  feedback: Localized | null;
}

export function checkChoice(task: ChoiceTask, answer: unknown): AnswerVerdict | null {
  if (typeof answer !== "string" || !task.options.some((o) => o.id === answer)) return null;
  const passed = answer === task.correct;
  return { passed, feedback: passed ? null : task.hint };
}

export function checkOrder(task: OrderTask, answer: unknown): AnswerVerdict | null {
  const ids = task.steps.map((s) => s.id);
  if (!Array.isArray(answer) || answer.length !== ids.length) return null;
  if (new Set(answer).size !== ids.length || !answer.every((a) => typeof a === "string" && ids.includes(a))) return null;
  const passed = answer.every((a, i) => a === ids[i]);
  return { passed, feedback: passed ? null : task.hint };
}

/** `answer` maps each left id to the right id the child joined it to. */
export function checkMatch(task: MatchTask, answer: unknown): AnswerVerdict | null {
  const ids = task.pairs.map((p) => p.id);
  if (typeof answer !== "object" || answer === null || Array.isArray(answer)) return null;
  const entries = Object.entries(answer as Record<string, unknown>);
  if (entries.length !== ids.length) return null;
  if (!entries.every(([l, r]) => ids.includes(l) && typeof r === "string" && ids.includes(r))) return null;
  if (new Set(entries.map(([, r]) => r)).size !== ids.length) return null;
  const passed = entries.every(([l, r]) => l === r);
  return { passed, feedback: passed ? null : task.hint };
}

/**
 * What the browser may see of a task: everything but the answer. A child who
 * opens dev tools at nine is rare; a child whose older brother does is not.
 */
export function publicTask<T extends { kind: string }>(task: T): T {
  if (task.kind === "choice") {
    const { correct: _c, ...rest } = task as unknown as ChoiceTask;
    void _c;
    // Authors write the right answer first more often than not (four in five,
    // when this was measured); left in that order the page teaches "pick the
    // top one". Numbers go out sorted, which is their natural order.
    return { ...rest, options: choiceOrder(rest.options, rest.id) } as unknown as T;
  }
  if (task.kind === "scratch") {
    const { reference: _r, wrong: _w, checks: _k, scenarios: _s, ...rest } = task as unknown as Record<string, unknown>;
    void _r; void _w; void _k; void _s;
    return rest as unknown as T;
  }
  if (task.kind === "order") {
    // Steps go out in a fixed shuffle, so the page cannot read the answer off them.
    const order = task as unknown as OrderTask;
    return { ...order, steps: stableShuffle(order.steps, order.id) } as unknown as T;
  }
  if (task.kind === "match") {
    // Left column in order; the right column as a separate shuffled list.
    const match = task as unknown as MatchTask;
    return {
      ...match,
      pairs: undefined,
      left: match.pairs.map((p) => ({ id: p.id, label: p.left, picture: p.picture })),
      right: stableShuffle(
        match.pairs.map((p) => ({ id: p.id, label: p.right })),
        match.id,
      ),
    } as unknown as T;
  }
  return task;
}

/** The order a choice task's options are shown in: numbers ascending, anything else a fixed shuffle. */
export function choiceOrder<T extends { label: { ru: string } }>(options: readonly T[], seed: string): T[] {
  const numeric = options.every((o) => /^-?\d+([.,]\d+)?$/.test(o.label.ru.trim()));
  if (numeric) return [...options].sort((a, b) => parseFloat(a.label.ru.replace(",", ".")) - parseFloat(b.label.ru.replace(",", ".")));
  return stableShuffle(options, seed);
}

/** Deterministic and never the identity permutation (for 2+ items). */
export function stableShuffle<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((x, i) => x === items[i])) out.push(out.shift() as T);
  return out;
}
