import type { ChoiceTask, LearnTask, Localized, MatchTask, OrderTask, Picture } from "./types";

/**
 * Short constructors for the non-Scratch tasks, so a lesson file reads as the
 * lesson: what the child sees, in both languages, and what counts as right.
 * Scratch tasks stay literal objects — their checks deserve to be read in full.
 */

type Opt = [id: string, label: Localized, picture?: Picture];

const pic = (p?: Picture) => (p ? { picture: p } : {});

export const art = (key: Extract<Picture, { art: unknown }>["art"]): Picture => ({ art: key });
export const emoji = (e: string): Picture => ({ emoji: e });

export function learn(
  id: string,
  objective: string,
  title: Localized,
  body: Localized[],
  extra: { code?: Localized; pictures?: LearnTask["pictures"] } = {},
): LearnTask {
  return { id, kind: "learn", objective, title, prompt: body[0], body, ...extra };
}

export function choice(
  id: string,
  objective: string,
  title: Localized,
  prompt: Localized,
  options: Opt[],
  correct: string,
  hint: Localized,
  extra: { code?: Localized; showMe?: ChoiceTask["showMe"] } = {},
): ChoiceTask {
  return {
    id,
    kind: "choice",
    objective,
    title,
    prompt,
    options: options.map(([oid, label, p]) => ({ id: oid, label, ...pic(p) })),
    correct,
    hint,
    ...extra,
  };
}

export function order(
  id: string,
  objective: string,
  title: Localized,
  prompt: Localized,
  steps: [id: string, label: Localized, picture?: Picture][],
  hint: Localized,
  extra: { blocks?: boolean; showMe?: OrderTask["showMe"] } = {},
): OrderTask {
  return { id, kind: "order", objective, title, prompt, steps: steps.map(([sid, label, p]) => ({ id: sid, label, ...pic(p) })), hint, ...extra };
}

export function match(
  id: string,
  objective: string,
  title: Localized,
  prompt: Localized,
  pairs: [id: string, left: Localized, right: Localized, picture?: Picture][],
  hint: Localized,
): MatchTask {
  return {
    id,
    kind: "match",
    objective,
    title,
    prompt,
    pairs: pairs.map(([pid, left, right, p]) => ({ id: pid, left, right, ...pic(p) })),
    hint,
  };
}
