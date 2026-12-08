/**
 * The model behind "explain it another way", grades 1–5.
 *
 * One small port and three implementations: `mock` (no network, answers from
 * the lesson's own hint), and an OpenAI-compatible client with two presets —
 * Qwen (Alibaba DashScope, compatible mode) and DeepSeek. Which one runs is
 * `PRIMARY_AI_PROVIDER`; `none` means there is no provider and no button.
 *
 * Deliberately not streaming and deliberately not Nova's port: the answer is
 * one or two sentences of JSON, checked as a whole before a child sees any of
 * it (see `explain.ts`). A half-streamed sentence cannot be taken back.
 */

export interface AiMessage {
  role: "system" | "user";
  content: string;
}

export interface AiCompletionRequest {
  messages: AiMessage[];
  maxTokens: number;
  signal: AbortSignal;
}

export interface AiCompletion {
  /** The raw model output: expected to be a JSON object, not yet trusted. */
  text: string;
  usage?: { inputTokens: number; outputTokens: number };
}

export interface PrimaryAiProvider {
  readonly id: "mock" | "qwen" | "deepseek";
  readonly model: string;
  complete(request: AiCompletionRequest): Promise<AiCompletion>;
}

export class PrimaryAiError extends Error {
  constructor(
    message: string,
    readonly kind: "auth" | "rate_limit" | "timeout" | "upstream" | "bad_output",
  ) {
    super(message);
    this.name = "PrimaryAiError";
  }
}

/**
 * Defaults per provider. Both speak `/chat/completions` with
 * `response_format: json_object`. Check the model names against the
 * provider's console before the first real key goes in — they get retired.
 */
export const PRESETS = {
  qwen: {
    baseUrl: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
    // Qwen3-family models think by default; a two-sentence nudge does not need it.
    extra: { enable_thinking: false } as Record<string, unknown>,
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-v4-flash",
    // Same reason; see `schools/config.ts` (nova.thinking) for what it costs.
    extra: { thinking: { type: "disabled" } } as Record<string, unknown>,
  },
} as const;

export interface ProviderConfig {
  provider: "none" | "mock" | "qwen" | "deepseek";
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

/** `null` when there is no provider to call: the feature is off. */
export function createProvider(cfg: ProviderConfig, fetchImpl: typeof fetch = fetch): PrimaryAiProvider | null {
  if (cfg.provider === "mock") return new MockProvider();
  if (cfg.provider === "qwen" || cfg.provider === "deepseek") {
    // No key, no calls: an operator turns a paid API on, never a default.
    if (!cfg.apiKey) return null;
    const preset = PRESETS[cfg.provider];
    return new OpenAiCompatibleProvider(cfg.provider, cfg.baseUrl ?? preset.baseUrl, cfg.model ?? preset.model, cfg.apiKey, preset.extra, fetchImpl);
  }
  return null;
}

export class OpenAiCompatibleProvider implements PrimaryAiProvider {
  constructor(
    readonly id: "qwen" | "deepseek",
    private readonly baseUrl: string,
    readonly model: string,
    private readonly apiKey: string,
    private readonly extra: Record<string, unknown>,
    private readonly fetchImpl: typeof fetch,
  ) {}

  async complete(request: AiCompletionRequest): Promise<AiCompletion> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: this.model,
          messages: request.messages,
          max_tokens: request.maxTokens,
          temperature: 0.3,
          stream: false,
          response_format: { type: "json_object" },
          ...this.extra,
        }),
        signal: request.signal,
      });
    } catch (err) {
      if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
        throw new PrimaryAiError("timed out", "timeout");
      }
      throw new PrimaryAiError("network failure", "upstream");
    }
    if (res.status === 401 || res.status === 403) throw new PrimaryAiError("credential refused", "auth");
    if (res.status === 429) throw new PrimaryAiError("provider rate limit", "rate_limit");
    if (!res.ok) throw new PrimaryAiError(`provider returned ${res.status}`, "upstream");

    let body: { choices?: { message?: { content?: string }; finish_reason?: string }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
    try {
      body = (await res.json()) as typeof body;
    } catch {
      throw new PrimaryAiError("provider returned non-JSON", "upstream");
    }
    const choice = body.choices?.[0];
    // Cut off at max_tokens: the JSON is unfinished and the sentence with it.
    if (!choice?.message?.content || choice.finish_reason === "length") throw new PrimaryAiError("no complete answer", "bad_output");
    return {
      text: choice.message.content,
      usage: body.usage ? { inputTokens: body.usage.prompt_tokens ?? 0, outputTokens: body.usage.completion_tokens ?? 0 } : undefined,
    };
  }
}

/**
 * No network. Rephrases nothing: it puts a kind opener in front of the
 * lesson's own hint, in the language asked for, as the JSON a real model is
 * asked for — so the whole path (validation, fallback, the button) runs in
 * development and the demo without a key.
 */
export class MockProvider implements PrimaryAiProvider {
  readonly id = "mock" as const;
  readonly model = "mock";

  async complete(request: AiCompletionRequest): Promise<AiCompletion> {
    if (request.signal.aborted) throw new PrimaryAiError("timed out", "timeout");
    const user = request.messages.find((m) => m.role === "user");
    const input = JSON.parse(user?.content ?? "{}") as { language?: string; hint?: string; what_went_wrong?: string };
    const kk = input.language === "kk";
    const opener = kk ? "Асықпай, тағы бір рет қарайық." : "Давай спокойно посмотрим ещё раз.";
    const nudge = input.what_went_wrong || input.hint || "";
    return { text: JSON.stringify({ text: `${opener} ${nudge}`.trim() }), usage: { inputTokens: 0, outputTokens: 0 } };
  }
}
