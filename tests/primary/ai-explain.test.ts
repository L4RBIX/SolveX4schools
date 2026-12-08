import { describe, expect, it, vi } from "vitest";
import { LESSONS } from "@schools/primary/content";
import type { ChoiceTask, OrderTask, PrimaryTask } from "@schools/primary/content/types";
import { buildMessages, explain, fallbackText, validate, type ExplainInput } from "@schools/primary/ai/explain";
import { MockProvider, createProvider, type PrimaryAiProvider } from "@schools/primary/ai/provider";

/**
 * The AI gateway's own rules, with no network: what a request may carry, what
 * an answer may say, and that every failure ends in the lesson's hint.
 */

const all = LESSONS.flatMap((l) => l.tasks.map((task) => ({ lesson: l, task })));
const firstChoice = all.find((x) => x.task.kind === "choice" && x.lesson.grade === 3)!;
const choice = firstChoice.task as ChoiceTask;
const order = all.find((x) => x.task.kind === "order")!.task as OrderTask;
const input = (task: PrimaryTask, locale: "ru" | "kk" = "ru"): ExplainInput => ({
  task,
  grade: 3,
  locale,
  feedback: "hint" in task ? task.hint : { ru: "Кот не дошёл до яблока.", kk: "Мысық алмаға жетпеді." },
});

function fakeFetch(reply: unknown, status = 200) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(reply), { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

const reply = (text: string, finish = "stop") => ({
  choices: [{ message: { content: JSON.stringify({ text }) }, finish_reason: finish }],
  usage: { prompt_tokens: 120, completion_tokens: 30 },
});

describe("provider selection", () => {
  it("is off by default and without a key: nothing to call, no button", () => {
    expect(createProvider({ provider: "none" })).toBeNull();
    expect(createProvider({ provider: "qwen" })).toBeNull();
    expect(createProvider({ provider: "deepseek", apiKey: "" })).toBeNull();
    expect(createProvider({ provider: "mock" })).toBeInstanceOf(MockProvider);
  });

  it("speaks OpenAI-compatible JSON mode to Qwen", async () => {
    const f = fakeFetch(reply("Посмотри ещё раз на условие."));
    const p = createProvider({ provider: "qwen", apiKey: "test-key" }, f.impl)!;
    const out = await p.complete({ messages: buildMessages(input(choice)), maxTokens: 200, signal: AbortSignal.timeout(1000) });
    expect(f.calls[0]!.url).toBe("https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions");
    const body = JSON.parse(String(f.calls[0]!.init.body));
    expect(body).toMatchObject({ model: "qwen-plus", max_tokens: 200, stream: false, response_format: { type: "json_object" }, enable_thinking: false });
    expect((f.calls[0]!.init.headers as Record<string, string>).authorization).toBe("Bearer test-key");
    expect(out.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it("switches to DeepSeek by env alone, with base URL and model overridable", async () => {
    const f = fakeFetch(reply("Посмотри ещё раз на условие."));
    await createProvider({ provider: "deepseek", apiKey: "k" }, f.impl)!.complete({ messages: [], maxTokens: 50, signal: AbortSignal.timeout(1000) });
    expect(f.calls[0]!.url).toBe("https://api.deepseek.com/chat/completions");
    expect(JSON.parse(String(f.calls[0]!.init.body))).toMatchObject({ model: "deepseek-v4-flash", thinking: { type: "disabled" } });

    const g = fakeFetch(reply("x"));
    await createProvider({ provider: "qwen", apiKey: "k", baseUrl: "http://127.0.0.1:9/v1/", model: "qwen-turbo" }, g.impl)!.complete({ messages: [], maxTokens: 50, signal: AbortSignal.timeout(1000) });
    expect(g.calls[0]!.url).toBe("http://127.0.0.1:9/v1/chat/completions");
    expect(JSON.parse(String(g.calls[0]!.init.body)).model).toBe("qwen-turbo");
  });
});

describe("what a request carries", () => {
  it("is lesson text and grader feedback only — no answer, no child", () => {
    for (const { lesson, task } of all) {
      if (task.kind === "learn") continue;
      const msgs = buildMessages({ task, grade: lesson.grade, locale: "ru", feedback: "hint" in task ? task.hint : null });
      const payload = JSON.parse(msgs[1]!.content);
      expect(Object.keys(payload).sort()).toEqual(["grade", "hint", "language", "task_prompt", "task_title", "what_went_wrong"]);
      const wire = JSON.stringify(msgs);
      if (task.kind === "choice") {
        const right = task.options.find((o) => o.id === task.correct)!.label.ru;
        // The right option is not in the request, unless the task's own visible text already says it.
        if (right.length >= 4 && !task.prompt.ru.includes(right) && !task.title.ru.includes(right)) expect(wire, task.id).not.toContain(right);
      }
      if (task.kind === "order") {
        // The order of the steps never appears as a list.
        expect(wire, task.id).not.toContain(task.steps.map((s) => s.label.ru).join(", "));
      }
    }
  });

  it("has no way to take a child's details: the request is the same for every child", () => {
    // buildMessages takes no viewer, so two children's requests cannot differ.
    expect(buildMessages(input(choice))).toEqual(buildMessages(input(choice)));
    expect(buildMessages.length).toBe(1);
  });
});

describe("what an answer may say", () => {
  const right = choice.options.find((o) => o.id === choice.correct)!;

  it("takes a short nudge in the asked language", () => {
    expect(validate(JSON.stringify({ text: "Посмотри, что кот делает сначала." }), input(choice))).toMatchObject({ ok: true });
    expect(validate(JSON.stringify({ text: "Алдымен мысық не істейтінін қара." }), input(choice, "kk"))).toMatchObject({ ok: true });
  });

  it.each([
    ["not JSON", "Посмотри ещё раз", "not_json"],
    ["Russian for a Kazakh screen", JSON.stringify({ text: "Посмотри, что кот делает сначала." }), "language"],
    ["code", JSON.stringify({ text: "Поставь блок идти (10) шагов в начало." }), "code"],
    ["a list", JSON.stringify({ text: "Сначала так.\nПотом так." }), "format"],
    ["a link", JSON.stringify({ text: "Посмотри тут: https://example.com сейчас" }), "format"],
    ["the right answer, said as such", JSON.stringify({ text: "Правильный ответ — второй, выбери его." }), "names_answer"],
    ["too long", JSON.stringify({ text: "Подумай. ".repeat(60) }), "length"],
  ])("refuses %s", (_name, raw, reason) => {
    const locale = reason === "language" ? "kk" : "ru";
    expect(validate(raw, input(choice, locale))).toEqual({ ok: false, reason });
  });

  it("refuses the right option by name, and two steps of an order", () => {
    const label = right.label.ru.replace(/[«»"]/g, "");
    expect(validate(JSON.stringify({ text: `Подумай ещё: ${label} — подходит?` }), input(choice))).toMatchObject({ ok: false });
    const [a, b] = order.steps;
    expect(validate(JSON.stringify({ text: `Подумай, что раньше: ${a!.label.ru}?` }), input(order))).toMatchObject({ ok: true });
    expect(validate(JSON.stringify({ text: `Сначала ${a!.label.ru}, потом ${b!.label.ru}.` }), input(order))).toEqual({ ok: false, reason: "names_answer" });
  });
});

describe("explain(), end to end with a fake provider", () => {
  const deps = (provider: PrimaryAiProvider) => ({ provider, timeoutMs: 100, maxOutputTokens: 200 });

  it("passes a good answer through", async () => {
    const r = await explain(input(choice), deps(createProvider({ provider: "qwen", apiKey: "k" }, fakeFetch(reply("Посмотри, что кот делает сначала.")).impl)!));
    expect(r).toMatchObject({ source: "ai", text: "Посмотри, что кот делает сначала." });
  });

  it("falls back to the lesson's hint on a slow, failing, cut-off or leaking provider", async () => {
    const hang: PrimaryAiProvider = { id: "qwen", model: "x", complete: () => new Promise(() => {}) };
    const t0 = Date.now();
    expect(await explain(input(choice), deps(hang))).toMatchObject({ source: "fallback", reason: "timeout", text: choice.hint.ru });
    expect(Date.now() - t0).toBeLessThan(1000);

    const auth = createProvider({ provider: "deepseek", apiKey: "k" }, fakeFetch({ error: "bad key" }, 401).impl)!;
    expect(await explain(input(choice), deps(auth))).toMatchObject({ source: "fallback", reason: "auth" });

    const cut = createProvider({ provider: "deepseek", apiKey: "k" }, fakeFetch(reply("Посмотри, что", "length")).impl)!;
    expect(await explain(input(choice), deps(cut))).toMatchObject({ source: "fallback", reason: "bad_output" });

    const leak = createProvider({ provider: "deepseek", apiKey: "k" }, fakeFetch(reply("Правильный ответ — первый.")).impl)!;
    expect(await explain(input(choice, "ru"), deps(leak))).toMatchObject({ source: "fallback", reason: "names_answer", text: choice.hint.ru });
  });

  it("falls back in the child's language", async () => {
    const down: PrimaryAiProvider = { id: "qwen", model: "x", complete: vi.fn().mockRejectedValue(new Error("boom")) };
    const r = await explain(input(choice, "kk"), deps(down));
    expect(r.text).toBe(choice.hint.kk);
    expect(fallbackText({ ...input(choice, "kk"), feedback: null })).toBe(choice.hint.kk);
  });

  it("mock answers from the hint, in ru and kk, through the same checks", async () => {
    const ru = await explain(input(choice), deps(new MockProvider()));
    const kk = await explain(input(choice, "kk"), deps(new MockProvider()));
    expect(ru).toMatchObject({ source: "ai" });
    expect(ru.text).toContain(choice.hint.ru);
    expect(kk).toMatchObject({ source: "ai" });
    expect(kk.text).toContain(choice.hint.kk!);
  });
});
