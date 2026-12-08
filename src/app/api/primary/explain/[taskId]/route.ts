import { config } from "@schools/config";
import { getStoreHandle } from "@schools/store";
import { canOpenNow, primaryViewer } from "@schools/primary/access";
import { findTask } from "@schools/primary/content";
import type { Localized } from "@schools/primary/content/types";
import { explain, buildMessages, estimateTokens, fallbackText, type ExplainInput } from "@schools/primary/ai/explain";
import { createProvider } from "@schools/primary/ai/provider";
import { latestAttempt } from "@schools/primary/store";
import { takeToken } from "@schools/lib/rate-limit";
import { opsLog } from "@schools/ops/counters";

/**
 * POST /api/primary/explain/:taskId  { locale: "ru" | "kk" }
 *
 * "Explain it another way" after a failed check. Off (404) unless
 * PRIMARY_AI_PROVIDER names a provider. Only for a learner, only in an open
 * lesson that is not a mock test, and only after the child's own last check
 * on this task failed — the feedback it rewords is read from that recorded
 * attempt, never taken from the browser. It writes nothing and changes no
 * verdict. Whatever goes wrong, the child gets the lesson's own hint.
 */

export const runtime = "nodejs";

function slowDown(retryAfterSeconds: number) {
  return Response.json({ error: "slow_down", retryAfterSeconds }, { status: 429, headers: { "retry-after": String(retryAfterSeconds) } });
}

export async function POST(req: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const cfg = config.primaryAi;
  const provider = createProvider(cfg);
  if (!provider) return Response.json({ error: "disabled" }, { status: 404 });

  const { taskId } = await params;
  const viewer = await primaryViewer();
  const found = findTask(taskId);
  if (!viewer || !found || !(await canOpenNow(viewer, found.lesson))) return Response.json({ error: "not_found" }, { status: 404 });
  if (viewer.mode !== "learner") return Response.json({ error: "learners_only" }, { status: 403 });
  const { lesson, task } = found;
  // A mock test is practice for a СОР: the hints it has are the help it gives.
  if (lesson.kind === "mock" || task.kind === "learn") return Response.json({ error: "not_available" }, { status: 404 });

  let locale: "ru" | "kk" = "ru";
  try {
    const body = (await req.json()) as { locale?: unknown };
    if (body.locale === "kk") locale = "kk";
  } catch {
    // No body: Russian.
  }

  const { sql } = await getStoreHandle();
  const last = await latestAttempt(sql, viewer.user.userId, taskId);
  if (!last || last.passed) return Response.json({ error: "no_failed_attempt" }, { status: 409 });
  const feedback = ((last.result as { feedback?: Localized | null } | null)?.feedback ?? null) as Localized | null;
  const input: ExplainInput = { task, grade: lesson.grade, locale, feedback };

  const perLearner = { capacity: cfg.perLearnerBurst, refillPerMinute: cfg.perLearnerPerHour / 60 };
  const take = await takeToken(`primary-ai:${viewer.user.userId}`, perLearner);
  if (!take.ok) return slowDown(take.retryAfterSeconds);

  // The school's token budget, reserved up front at its upper bound.
  const monthly = cfg.monthlyTokensPerSchool;
  const cost = estimateTokens(buildMessages(input), cfg.maxOutputTokens);
  const budget = await takeToken(`primary-ai-tokens:${viewer.placement.schoolId}`, { capacity: Math.max(cost, Math.floor(monthly / 10)), refillPerMinute: monthly / (30 * 24 * 60) }, cost);
  if (!budget.ok) {
    opsLog("primary.ai_explain", { task_id: taskId, provider: provider.id, source: "fallback", reason: "school_budget" });
    return Response.json({ text: fallbackText(input), source: "fallback" });
  }

  const result = await explain(input, { provider, timeoutMs: cfg.timeoutMs, maxOutputTokens: cfg.maxOutputTokens });
  // What happened, never what was said: the log holds no child's words and no model text.
  opsLog("primary.ai_explain", {
    task_id: taskId,
    provider: provider.id,
    source: result.source,
    reason: result.reason ?? "",
    input_tokens: result.usage?.inputTokens ?? -1,
    output_tokens: result.usage?.outputTokens ?? -1,
  });
  return Response.json({ text: result.text, source: result.source });
}
