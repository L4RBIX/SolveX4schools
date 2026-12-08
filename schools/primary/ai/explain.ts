import type { Grade, Localized, PrimaryTask } from "../content/types";
import { PrimaryAiError, type AiMessage, type PrimaryAiProvider } from "./provider";

/**
 * "Explain it another way": after a failed check, the same nudge in other
 * words, for a child of 6–11, in Russian or Kazakh.
 *
 * Three rules, each enforced here rather than asked of the model:
 *
 * 1. **The grader decides.** This runs after a verdict and cannot change it;
 *    it is handed the verdict's own feedback and only rewords it.
 * 2. **Nothing personal leaves.** `buildMessages` takes a task, a grade, a
 *    language and the grader's feedback — no viewer, no name, no id, no class,
 *    and none of the child's own work (their project can hold their name in a
 *    "say" block). The request is a function of the lesson, not of the child.
 * 3. **No answers.** The model never sees one: the right option, the order of
 *    the steps, the matching pairs and the reference program stay out of the
 *    request. What comes back is still checked (`validate`) — a model can
 *    guess — and anything off falls back to the lesson's own hint.
 */

export type Locale = "ru" | "kk";

export interface ExplainInput {
  task: PrimaryTask;
  grade: Grade;
  locale: Locale;
  /** The deterministic feedback of the child's last failed check. */
  feedback: Localized | null;
}

export interface ExplainResult {
  text: string;
  source: "ai" | "fallback";
  /** Why it fell back. For the ops log; the child sees the hint either way. */
  reason?: string;
  usage?: { inputTokens: number; outputTokens: number };
}

const SYSTEM = `Ты — добрый помощник учителя информатики в начальной школе Казахстана (Scratch).
Ребёнок ошибся в задании. Программа-проверщик уже решила, что ответ неверный; это решение не обсуждается.
Твоя задача — сказать ту же подсказку другими словами, проще, для ребёнка указанного класса.

Правила:
- Пиши на языке из поля "language": "ru" — по-русски, "kk" — по-казахски.
- Одно-два коротких предложения, не больше 200 символов. Без списков и переносов строк.
- Никогда не называй правильный ответ, правильный вариант, порядок шагов или готовую программу. Наводи вопросом.
- Не пиши код и блоки Scratch. Не говори, что ответ правильный.
- Не спрашивай имя и ничего личного.
- Ответ — только JSON-объект: {"text": "..."}`;

/** The hint a child already has: the floor every path falls back to. */
export function fallbackText(input: ExplainInput): string {
  const hint = "hint" in input.task ? input.task.hint : null;
  const pick = input.feedback ?? hint;
  return pick ? local(pick, input.locale) : input.locale === "kk" ? "Тапсырманы қайта оқып көр." : "Прочитай задание ещё раз.";
}

function local(text: Localized, locale: Locale): string {
  return (locale === "kk" ? text.kk : undefined) ?? text.ru;
}

/** The whole request. Every field is lesson content or the grader's own words. */
export function buildMessages(input: ExplainInput): AiMessage[] {
  const { task, grade, locale } = input;
  const hint = "hint" in task ? local(task.hint, locale) : null;
  const payload = {
    grade,
    language: locale,
    task_title: local(task.title, locale),
    task_prompt: local(task.prompt, locale),
    what_went_wrong: input.feedback ? local(input.feedback, locale) : null,
    hint,
  };
  return [
    { role: "system", content: SYSTEM },
    { role: "user", content: JSON.stringify(payload) },
  ];
}

/** Rough upper bound for the token budget: Cyrillic runs about 2–3 characters a token. */
export function estimateTokens(messages: AiMessage[], maxOutput: number): number {
  return Math.ceil(messages.reduce((n, m) => n + m.content.length, 0) / 2) + maxOutput;
}

const KAZAKH_LETTERS = /[әғқңөұүһі]/iu;

function wholeWord(text: string, phrase: string): boolean {
  const p = phrase.toLowerCase().replace(/[«»"!?.,:;]/g, "").trim();
  if (!p) return false;
  const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(text.toLowerCase());
}

/** What the answer is, for a task, in phrases that must not come back. */
function answerPhrases(task: PrimaryTask, locale: Locale): { any: string[]; atMostOne: string[] } {
  if (task.kind === "choice") {
    const right = task.options.find((o) => o.id === task.correct);
    const label = right ? local(right.label, locale) : "";
    // Short words ("да") are everywhere; numbers are not, and are the answer.
    return { any: label.length >= 3 || /^\d+$/.test(label) ? [label] : [], atMostOne: [] };
  }
  if (task.kind === "order") return { any: [], atMostOne: task.steps.map((s) => local(s.label, locale)) };
  if (task.kind === "match") return { any: task.pairs.map((p) => `${local(p.left, locale)} — ${local(p.right, locale)}`), atMostOne: [] };
  return { any: [], atMostOne: [] };
}

export function validate(raw: string, input: ExplainInput): { ok: true; text: string } | { ok: false; reason: string } {
  let text: unknown;
  try {
    text = (JSON.parse(raw) as { text?: unknown }).text;
  } catch {
    return { ok: false, reason: "not_json" };
  }
  if (typeof text !== "string") return { ok: false, reason: "no_text" };
  const t = text.trim();
  if (t.length < 8 || t.length > 300) return { ok: false, reason: "length" };
  if (/[\n{}`<>]|https?:|www\.|@/.test(t)) return { ok: false, reason: "format" };
  // Scratch code: "идти (10) шагов", "[Привет!]".
  if (/\(\s*-?\d+\s*\)|\[[^\]]*\]/.test(t)) return { ok: false, reason: "code" };
  if (input.locale === "kk" ? !KAZAKH_LETTERS.test(t) : KAZAKH_LETTERS.test(t)) return { ok: false, reason: "language" };
  if (/правильн\p{L}*\s+(ответ|вариант)|дұрыс\s+(жауап|нұсқа)/iu.test(t)) return { ok: false, reason: "names_answer" };

  const { any, atMostOne } = answerPhrases(input.task, input.locale);
  if (any.some((p) => wholeWord(t, p))) return { ok: false, reason: "names_answer" };
  // One step named is a nudge ("what comes before X?"); two is the order.
  if (atMostOne.filter((p) => wholeWord(t, p)).length >= 2) return { ok: false, reason: "names_answer" };
  return { ok: true, text: t };
}

export async function explain(
  input: ExplainInput,
  deps: { provider: PrimaryAiProvider; timeoutMs: number; maxOutputTokens: number },
): Promise<ExplainResult> {
  const fallback = (reason: string, usage?: ExplainResult["usage"]): ExplainResult => ({ text: fallbackText(input), source: "fallback", reason, usage });
  const messages = buildMessages(input);
  try {
    const signal = AbortSignal.timeout(deps.timeoutMs);
    // Raced as well as passed: a provider that ignores the signal still cannot keep a child waiting.
    const timedOut = new Promise<never>((_, reject) =>
      signal.addEventListener("abort", () => reject(new PrimaryAiError("timed out", "timeout")), { once: true }),
    );
    const out = await Promise.race([deps.provider.complete({ messages, maxTokens: deps.maxOutputTokens, signal }), timedOut]);
    const checked = validate(out.text, input);
    if (!checked.ok) return fallback(checked.reason, out.usage);
    return { text: checked.text, source: "ai", usage: out.usage };
  } catch (err) {
    return fallback(err instanceof PrimaryAiError ? err.kind : "error");
  }
}
