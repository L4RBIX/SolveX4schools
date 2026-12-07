"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button3D } from "@/components/brilliant/lesson/button-3d";
import type {
  PublicChoiceTask, PublicLesson, PublicOrderTask, PublicScratchTask, PublicTask,
} from "@schools/primary/content/public";
import type { Localized } from "@schools/primary/content/types";
import { BlocksCode } from "./blocks-code";
import { ScratchFrame, type ScratchFrameHandle } from "./scratch-frame";

/**
 * One primary lesson: a row of tasks, one on screen at a time.
 *
 * Choice and order tasks are a card in the middle of the page. A Scratch task
 * is the editor, full height, with the task and the Check button in a column
 * beside it — the child reads, builds, presses Check, reads one sentence of
 * feedback, and fixes one thing.
 */

type Locale = "ru" | "kk";
type Verdict = { passed: boolean; feedback: Localized | null };
type CheckState =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "done"; verdict: Verdict }
  | { state: "error"; message: Localized };

const UI = {
  back: { ru: "Уроки", kk: "Сабақтар" },
  check: { ru: "Проверить", kk: "Тексеру" },
  checking: { ru: "Проверяем…", kk: "Тексерілуде…" },
  next: { ru: "Дальше", kk: "Келесі" },
  done: { ru: "Урок пройден!", kk: "Сабақ аяқталды!" },
  passed: { ru: "Молодец! Задание выполнено.", kk: "Жарайсың! Тапсырма орындалды." },
  tryAgain: { ru: "Почти! Исправь и проверь ещё раз.", kk: "Сәл қалды! Түзетіп, қайта тексер." },
  preview: {
    ru: "Режим учителя: ответы проверяются, но не сохраняются.",
    kk: "Мұғалім режимі: жауаптар тексеріледі, бірақ сақталмайды.",
  },
  yourOrder: { ru: "Твой порядок", kk: "Сенің ретің" },
  steps: { ru: "Нажимай на шаги по порядку", kk: "Қадамдарды ретімен бас" },
  reset: { ru: "Сначала", kk: "Басынан" },
  network: { ru: "Не получилось проверить. Попробуй ещё раз.", kk: "Тексеру мүмкін болмады. Қайта байқап көр." },
  busy: { ru: "Проверка занята. Подожди минутку и нажми ещё раз.", kk: "Тексеру бос емес. Сәл күтіп, қайта бас." },
  saved: { ru: "Сохранено", kk: "Сақталды" },
  saving: { ru: "Сохраняем…", kk: "Сақталуда…" },
} satisfies Record<string, Localized>;

const L = (text: Localized, locale: Locale) => (locale === "kk" && text.kk ? text.kk : text.ru);

interface Props {
  lesson: PublicLesson;
  /** Task ids this learner has passed before. */
  passed: string[];
  mode: "learner" | "preview";
  initialLocale: Locale;
  backHref: string;
}

export function LessonPlayer({ lesson, passed: passedBefore, mode, initialLocale, backHref }: Props) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [passed, setPassed] = useState(() => new Set(passedBefore));
  const firstOpen = lesson.tasks.findIndex((t) => !passedBefore.includes(t.id));
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const task = lesson.tasks[index];
  const allDone = lesson.tasks.every((t) => passed.has(t.id));

  const markPassed = useCallback((id: string) => setPassed((p) => new Set(p).add(id)), []);
  const next = index < lesson.tasks.length - 1 ? () => setIndex(index + 1) : null;

  return (
    <div className="flex h-dvh flex-col bg-b-bg font-b-sans text-b-fg">
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-b-border px-4 md:px-6">
        <Link href={backHref} className="text-[15px] font-medium text-b-text-2 hover:text-b-fg">
          ← {L(UI.back, locale)}
        </Link>
        <h1 className="min-w-0 truncate text-[17px] font-semibold">{L(lesson.title, locale)}</h1>
        <nav aria-label="Задания" className="ml-auto flex items-center gap-2">
          {lesson.tasks.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-current={i === index ? "step" : undefined}
              aria-label={`${i + 1}. ${L(t.title, locale)}${passed.has(t.id) ? " ✓" : ""}`}
              className={[
                "flex size-9 items-center justify-center rounded-full text-[15px] font-semibold tabular-nums transition-colors",
                passed.has(t.id) ? "bg-b-green text-b-on-fill" : "bg-b-fg/8 text-b-fg",
                i === index ? "ring-2 ring-b-fg ring-offset-2 ring-offset-b-bg" : "",
              ].join(" ")}
            >
              {passed.has(t.id) ? "✓" : i + 1}
            </button>
          ))}
        </nav>
        <div className="flex overflow-hidden rounded-full border border-b-border text-[13px] font-semibold">
          {(["ru", "kk"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLocale(l)}
              aria-pressed={locale === l}
              className={`px-3 py-1.5 ${locale === l ? "bg-b-fg text-b-bg" : "text-b-text-2"}`}
            >
              {l === "ru" ? "РУС" : "ҚАЗ"}
            </button>
          ))}
        </div>
      </header>

      {mode === "preview" && (
        <p className="shrink-0 bg-b-purple/10 px-6 py-2 text-[14px] text-b-purple">{L(UI.preview, locale)}</p>
      )}

      <main className="min-h-0 flex-1">
        {task.kind === "scratch" ? (
          <ScratchTaskView
            key={task.id}
            task={task}
            locale={locale}
            mode={mode}
            passed={passed.has(task.id)}
            onPassed={() => markPassed(task.id)}
            onNext={next}
            allDone={allDone}
          />
        ) : (
          <div className="h-full overflow-y-auto">
            <div className="mx-auto max-w-2xl px-5 py-10">
              <TaskHeader task={task} locale={locale} />
              {task.kind === "choice" ? (
                <ChoiceView
                  key={task.id}
                  task={task}
                  locale={locale}
                  onPassed={() => markPassed(task.id)}
                  onNext={next}
                  allDone={allDone}
                />
              ) : (
                <OrderView
                  key={task.id}
                  task={task}
                  locale={locale}
                  onPassed={() => markPassed(task.id)}
                  onNext={next}
                  allDone={allDone}
                />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function TaskHeader({ task, locale }: { task: PublicTask; locale: Locale }) {
  return (
    <>
      <h2 className="text-[26px] leading-[32px] font-semibold tracking-[-0.01em]">{L(task.title, locale)}</h2>
      <p className="mt-3 text-[18px] leading-[28px]">{L(task.prompt, locale)}</p>
    </>
  );
}

/* ------------------------------------------------------------------ check */

async function postCheck(taskId: string, body: BodyInit, contentType: string): Promise<CheckState> {
  try {
    const res = await fetch(`/api/primary/check/${encodeURIComponent(taskId)}`, {
      method: "POST",
      headers: { "content-type": contentType },
      body,
    });
    if (res.status === 503) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { state: "error", message: data.error === "grader_busy" ? UI.busy : UI.network };
    }
    if (!res.ok) return { state: "error", message: UI.network };
    const data = (await res.json()) as Verdict;
    return { state: "done", verdict: { passed: data.passed, feedback: data.feedback } };
  } catch {
    return { state: "error", message: UI.network };
  }
}

function Feedback({ check, locale }: { check: CheckState; locale: Locale }) {
  if (check.state === "done" && check.verdict.passed) {
    return (
      <div role="status" className="rounded-2xl bg-b-green/12 px-5 py-4 text-[17px] leading-[26px] font-medium text-b-green">
        {L(UI.passed, locale)}
      </div>
    );
  }
  if (check.state === "done") {
    return (
      <div role="status" className="rounded-2xl bg-b-warn-cta/15 px-5 py-4 text-[17px] leading-[26px]">
        <p className="font-semibold">{L(UI.tryAgain, locale)}</p>
        {check.verdict.feedback && <p className="mt-1">{L(check.verdict.feedback, locale)}</p>}
      </div>
    );
  }
  if (check.state === "error") {
    return (
      <div role="status" className="rounded-2xl bg-b-fg/8 px-5 py-4 text-[16px] leading-[24px]">
        {L(check.message, locale)}
      </div>
    );
  }
  return null;
}

function CheckOrNext({
  check,
  canCheck,
  onCheck,
  onNext,
  allDone,
  locale,
}: {
  check: CheckState;
  canCheck: boolean;
  onCheck: () => void;
  onNext: (() => void) | null;
  allDone: boolean;
  locale: Locale;
}) {
  const passedNow = check.state === "done" && check.verdict.passed;
  if (passedNow && onNext) {
    return (
      <Button3D variant="ok" onClick={onNext}>
        {L(UI.next, locale)}
      </Button3D>
    );
  }
  if (passedNow && allDone) {
    return (
      <p className="text-center text-[18px] font-semibold text-b-green">{L(UI.done, locale)}</p>
    );
  }
  return (
    <Button3D
      onClick={onCheck}
      disabled={!canCheck}
      busy={check.state === "checking"}
      busyLabel={L(UI.checking, locale)}
    >
      {check.state === "checking" ? L(UI.checking, locale) : L(UI.check, locale)}
    </Button3D>
  );
}

/* ----------------------------------------------------------------- choice */

function ChoiceView({
  task,
  locale,
  onPassed,
  onNext,
  allDone,
}: {
  task: PublicChoiceTask;
  locale: Locale;
  onPassed: () => void;
  onNext: (() => void) | null;
  allDone: boolean;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [check, setCheck] = useState<CheckState>({ state: "idle" });

  const submit = async () => {
    if (!picked) return;
    setCheck({ state: "checking" });
    const result = await postCheck(task.id, JSON.stringify({ answer: picked }), "application/json");
    setCheck(result);
    if (result.state === "done" && result.verdict.passed) onPassed();
  };
  const locked = check.state === "done" && check.verdict.passed;

  return (
    <div className="mt-6 flex flex-col gap-6">
      {task.code && (
        <div className="rounded-2xl border border-b-border bg-b-elevated p-5">
          <BlocksCode code={task.code.ru} />
        </div>
      )}
      <div role="radiogroup" className="flex flex-col gap-3">
        {task.options.map((o) => {
          const on = picked === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={locked}
              onClick={() => {
                setPicked(o.id);
                if (check.state !== "checking") setCheck({ state: "idle" });
              }}
              className={[
                "rounded-2xl border-2 px-5 py-4 text-left text-[18px] leading-[26px] transition-colors",
                on ? "border-b-blue bg-b-blue/8" : "border-b-border hover:border-b-fg/40",
                locked && !on ? "opacity-50" : "",
              ].join(" ")}
            >
              {L(o.label, locale)}
            </button>
          );
        })}
      </div>
      <Feedback check={check} locale={locale} />
      <CheckOrNext check={check} canCheck={!!picked} onCheck={submit} onNext={onNext} allDone={allDone} locale={locale} />
    </div>
  );
}

/* ------------------------------------------------------------------ order */

function OrderView({
  task,
  locale,
  onPassed,
  onNext,
  allDone,
}: {
  task: PublicOrderTask;
  locale: Locale;
  onPassed: () => void;
  onNext: (() => void) | null;
  allDone: boolean;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [check, setCheck] = useState<CheckState>({ state: "idle" });
  const byId = useMemo(() => new Map(task.steps.map((s) => [s.id, s])), [task.steps]);
  const locked = check.state === "done" && check.verdict.passed;

  const submit = async () => {
    setCheck({ state: "checking" });
    const result = await postCheck(task.id, JSON.stringify({ answer: chosen }), "application/json");
    setCheck(result);
    if (result.state === "done" && result.verdict.passed) onPassed();
  };

  return (
    <div className="mt-6 flex flex-col gap-6">
      <section>
        <h3 className="text-[15px] font-semibold text-b-text-2">{L(UI.yourOrder, locale)}</h3>
        <ol className="mt-3 flex flex-col gap-2">
          {task.steps.map((_, i) => {
            const id = chosen[i];
            const step = id ? byId.get(id) : undefined;
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={!step || locked}
                  onClick={() => {
                    setChosen(chosen.slice(0, i));
                    setCheck({ state: "idle" });
                  }}
                  className={[
                    "flex w-full items-center gap-4 rounded-2xl border-2 px-4 py-3 text-left text-[18px]",
                    step ? "border-b-blue bg-b-blue/8" : "border-dashed border-b-border text-b-text-off",
                  ].join(" ")}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-b-fg/8 text-[15px] font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  {step ? L(step.label, locale) : "…"}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      {!locked && (
        <section>
          <h3 className="text-[15px] font-semibold text-b-text-2">{L(UI.steps, locale)}</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {task.steps
              .filter((s) => !chosen.includes(s.id))
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setChosen([...chosen, s.id]);
                    setCheck({ state: "idle" });
                  }}
                  className="rounded-2xl border-2 border-b-border bg-b-elevated px-4 py-3 text-[18px] hover:border-b-fg/40"
                >
                  {L(s.label, locale)}
                </button>
              ))}
            {chosen.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setChosen([]);
                  setCheck({ state: "idle" });
                }}
                className="rounded-2xl px-4 py-3 text-[16px] text-b-text-2 underline"
              >
                {L(UI.reset, locale)}
              </button>
            )}
          </div>
        </section>
      )}
      <Feedback check={check} locale={locale} />
      <CheckOrNext
        check={check}
        canCheck={chosen.length === task.steps.length}
        onCheck={submit}
        onNext={onNext}
        allDone={allDone}
        locale={locale}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- scratch */

function ScratchTaskView({
  task,
  locale,
  mode,
  passed,
  onPassed,
  onNext,
  allDone,
}: {
  task: PublicScratchTask;
  locale: Locale;
  mode: "learner" | "preview";
  passed: boolean;
  onPassed: () => void;
  onNext: (() => void) | null;
  allDone: boolean;
}) {
  const editor = useRef<ScratchFrameHandle>(null);
  const [ready, setReady] = useState(false);
  const [check, setCheck] = useState<CheckState>({ state: "idle" });
  const [save, setSave] = useState<"idle" | "saving" | "saved">("idle");
  /** The latest project bytes we know of, so a language switch (which reloads the editor) loses nothing. */
  const latest = useRef<ArrayBuffer | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initialProject = useCallback(async () => {
    if (latest.current) return latest.current;
    if (mode === "learner") {
      const res = await fetch(`/api/primary/project/${encodeURIComponent(task.id)}`, { cache: "no-store" });
      if (res.status === 200) return res.arrayBuffer();
    }
    return new TextEncoder().encode(task.starterJson).buffer as ArrayBuffer;
  }, [mode, task.id, task.starterJson]);

  const persist = useCallback(async () => {
    if (!editor.current) return;
    const bytes = await editor.current.getProject();
    latest.current = bytes;
    if (mode !== "learner") return;
    setSave("saving");
    const res = await fetch(`/api/primary/project/${encodeURIComponent(task.id)}`, {
      method: "PUT",
      headers: { "content-type": "application/x.scratch.sb3" },
      body: bytes,
    }).catch(() => null);
    setSave(res?.ok ? "saved" : "idle");
  }, [mode, task.id]);

  const onChanged = useCallback(() => {
    if (check.state === "done") setCheck({ state: "idle" });
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void persist(), 1500);
  }, [check.state, persist]);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const submit = async () => {
    if (!editor.current) return;
    setCheck({ state: "checking" });
    let bytes: ArrayBuffer;
    try {
      bytes = await editor.current.getProject();
    } catch {
      setCheck({ state: "error", message: UI.network });
      return;
    }
    latest.current = bytes;
    void persist();
    const result = await postCheck(task.id, bytes, "application/x.scratch.sb3");
    setCheck(result);
    if (result.state === "done" && result.verdict.passed) onPassed();
  };

  return (
    <div className="flex h-full min-h-0">
      <aside className="flex w-[340px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-b-border p-5">
        <TaskHeader task={task} locale={locale} />
        {passed && check.state === "idle" && (
          <p className="text-[15px] font-medium text-b-green">✓ {L(UI.passed, locale)}</p>
        )}
        <Feedback check={check} locale={locale} />
        <div className="mt-auto flex flex-col gap-3">
          <CheckOrNext
            check={check}
            canCheck={ready}
            onCheck={submit}
            onNext={onNext}
            allDone={allDone}
            locale={locale}
          />
          {mode === "learner" && save !== "idle" && (
            <p className="text-center text-[13px] text-b-text-2">{L(save === "saving" ? UI.saving : UI.saved, locale)}</p>
          )}
        </div>
      </aside>
      <ScratchFrame
        ref={editor}
        locale={locale}
        initialProject={initialProject}
        onChanged={onChanged}
        onReady={() => setReady(true)}
        className="min-w-0 flex-1"
      />
    </div>
  );
}
