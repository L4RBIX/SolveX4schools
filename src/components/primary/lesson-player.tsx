"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Button3D } from "@/components/brilliant/lesson/button-3d";
import type {
  PublicChoiceTask, PublicLearnTask, PublicLesson, PublicMatchTask, PublicOrderTask, PublicScratchTask, PublicTask,
} from "@schools/primary/content/public";
import type { Localized } from "@schools/primary/content/types";
import { BlocksCode } from "./blocks-code";
import { ScratchFrame, type ScratchFrameHandle } from "./scratch-frame";
import { L, PictureView, ReadAloud, ShowMe, type Locale } from "./visuals";
import { rememberLocale } from "./locale-switch";
import { markSynced, readBackup, writeBackup } from "./project-backup";

/**
 * One primary lesson: a row of tasks, one on screen at a time.
 *
 * Choice and order tasks are a card in the middle of the page. A Scratch task
 * is the editor, full height, with the task and the Check button in a column
 * beside it — the child reads, builds, presses Check, reads one sentence of
 * feedback, and fixes one thing.
 */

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
  // kk: AI-written, for native review (KAZAKH_REVIEW.md)
  slowDown: { ru: "Не спеши! Подумай, что изменить, и проверь через полминуты.", kk: "Асықпа! Нені өзгерту керегін ойлан да, жарты минуттан кейін тексер." },
  saved: { ru: "Сохранено", kk: "Сақталды" },
  saving: { ru: "Сохраняем…", kk: "Сақталуда…" },
  listen: { ru: "Послушать задание", kk: "Тапсырманы тыңдау" },
  understood: { ru: "Понятно!", kk: "Түсінікті!" },
  matchLeft: { ru: "Нажми на картинку слева, потом — на ответ справа", kk: "Алдымен сол жақтағы суретті, содан кейін оң жақтағы жауапты бас" },
  mockBanner: {
    ru: "Пробный тест — это тренировка, а не оценка. Ошибся — прочитай подсказку и попробуй ещё раз. В конце будет разбор.",
    kk: "Сынақ тест — бұл баға емес, жаттығу. Қателессең — кеңесті оқып, қайта байқап көр. Соңында талдау болады.",
  },
  review: { ru: "Разбор", kk: "Талдау" },
  // kk: AI-written, for native review (KAZAKH_REVIEW.md)
  explain: { ru: "Объясни по-другому", kk: "Басқаша түсіндірші" },
  explaining: { ru: "Думаю…", kk: "Ойланып жатырмын…" },
  reviewTitle: { ru: "Разбор пробного теста", kk: "Сынақ тестінің талдауы" },
  reviewIntro: {
    ru: "Вот что получилось. Где стоит повторить — открой задание ещё раз или вернись к уроку.",
    kk: "Міне, не шықты. Қайталау керек жерде — тапсырманы қайта аш немесе сабаққа орал.",
  },
  firstTry: { ru: "с первого раза", kk: "бірінші реттен" },
  afterTries: { ru: "получилось с попытки №", kk: "шықты, талпыныс №" },
  notYet: { ru: "ещё не получилось", kk: "әлі шықпады" },
  notStarted: { ru: "не начато", kk: "басталмаған" },
  mastered: { ru: "Получается", kk: "Шығып жатыр" },
  practise: { ru: "Стоит повторить", kk: "Қайталаған жөн" },
  withTries: { ru: "Получилось не сразу", kk: "Бірден шықпады" },
  untouched: { ru: "Не начато", kk: "Басталмаған" },
  openTask: { ru: "Открыть задание", kk: "Тапсырманы ашу" },
  backToLesson: { ru: "Повторить урок", kk: "Сабақты қайталау" },
  download: { ru: "💾 Сохранить на компьютер", kk: "💾 Компьютерге сақтау" },
  upload: { ru: "📂 Открыть с компьютера", kk: "📂 Компьютерден ашу" },
  badFile: { ru: "Это не проект Scratch. Выбери файл .sb3.", kk: "Бұл Scratch жобасы емес. .sb3 файлын таңда." },
  offlineSaved: { ru: "Нет интернета — работа сохранена на этом компьютере", kk: "Интернет жоқ — жұмыс осы компьютерде сақталды" },
  hideTask: { ru: "Скрыть", kk: "Жасыру" },
  showTask: { ru: "Показать задание", kk: "Тапсырманы көрсету" },
} satisfies Record<string, Localized>;

interface Props {
  lesson: PublicLesson;
  /** Task ids this learner has passed before. */
  passed: string[];
  /** Checks so far per task id — the mock test's review reads them. */
  tries: Record<string, number>;
  /** For a mock test: the lesson that teaches each objective, to go back to. */
  revisit: Record<string, { id: string; title: Localized }>;
  /** Objective code → its wording in the curriculum. */
  objectiveNames: Record<string, Localized>;
  mode: "learner" | "preview";
  initialLocale: Locale;
  backHref: string;
  /** Opaque per-learner key for the offline copy of projects; null in preview. */
  backupScope: string | null;
  /** "Explain it another way" is switched on for this deployment (PRIMARY_AI_PROVIDER). */
  aiHelp?: boolean;
}

export function LessonPlayer({ lesson, passed: passedBefore, tries: triesBefore, revisit, objectiveNames, mode, initialLocale, backHref, backupScope, aiHelp = false }: Props) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [passed, setPassed] = useState(() => new Set(passedBefore));
  const firstOpen = lesson.tasks.findIndex((t) => !passedBefore.includes(t.id));
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [tries, setTries] = useState(triesBefore);
  const mock = lesson.kind === "mock";
  /** A mock test has one more step after its tasks: the review. */
  const reviewing = mock && index === lesson.tasks.length;
  const task = lesson.tasks[Math.min(index, lesson.tasks.length - 1)];
  const allDone = lesson.tasks.every((t) => passed.has(t.id));

  const markPassed = useCallback((id: string) => setPassed((p) => new Set(p).add(id)), []);
  const next = index < lesson.tasks.length - 1 ? () => setIndex(index + 1) : mock ? () => setIndex(lesson.tasks.length) : null;
  /** Grades 1–2: bigger type, bigger targets, the voice button up front. */
  const young = lesson.grade <= 2;
  const common = {
    locale,
    young,
    onNext: next,
    allDone,
    onPassed: () => markPassed(task.id),
    onTried: () => setTries((t) => ({ ...t, [task.id]: (t[task.id] ?? 0) + 1 })),
  };

  // A learner's own lessons only: a mock test keeps to its hints, a teacher's preview records no attempt to explain.
  const explainFor = aiHelp && mode === "learner" && !mock && !reviewing ? task.id : null;

  return (
    <ExplainContext.Provider value={explainFor}>
    <div className="flex h-dvh flex-col bg-b-bg font-b-sans text-b-fg">
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-b-border px-4 md:px-6">
        <Link href={backHref} className="shrink-0 whitespace-nowrap text-[15px] font-medium text-b-text-2 hover:text-b-fg">
          ← {L(UI.back, locale)}
        </Link>
        <h1 className="min-w-24 flex-1 truncate text-[17px] font-semibold">{L(lesson.title, locale)}</h1>
        {/* A fourteen-task mock test is wider than a tablet: the steps scroll, the language switch stays. */}
        <nav aria-label={locale === "kk" ? "Тапсырмалар" : "Задания"} data-steps className="flex min-w-0 items-center gap-2 overflow-x-auto px-1 py-1.5">
          {lesson.tasks.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-current={i === index ? "step" : undefined}
              aria-label={`${i + 1}. ${L(t.title, locale)}${passed.has(t.id) ? " ✓" : ""}`}
              className={[
                "flex size-9 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold tabular-nums transition-colors",
                passed.has(t.id) ? "bg-b-green text-b-on-fill" : "bg-b-fg/8 text-b-fg",
                i === index ? "ring-2 ring-b-fg ring-offset-2 ring-offset-b-bg" : "",
              ].join(" ")}
            >
              {passed.has(t.id) ? "✓" : i + 1}
            </button>
          ))}
        </nav>
        {mock && (
          <button
            type="button"
            onClick={() => setIndex(lesson.tasks.length)}
            aria-current={reviewing ? "step" : undefined}
            className={[
              "flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-b-fg/8 px-3 text-[14px] font-semibold",
              reviewing ? "ring-2 ring-b-fg ring-offset-2 ring-offset-b-bg" : "",
            ].join(" ")}
          >
            <span aria-hidden>📋</span>{L(UI.review, locale)}
          </button>
        )}
        <div className="flex shrink-0 overflow-hidden rounded-full border border-b-border text-[13px] font-semibold">
          {(["ru", "kk"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => {
                setLocale(l);
                rememberLocale(l);
              }}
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
      {mock && !reviewing && (
        <p className="shrink-0 bg-b-blue/10 px-6 py-2 text-[15px] font-medium">{L(UI.mockBanner, locale)}</p>
      )}

      <main className="min-h-0 flex-1">
        {reviewing ? (
          <MockReview
            lesson={lesson}
            passed={passed}
            tries={tries}
            revisit={revisit}
            objectiveNames={objectiveNames}
            locale={locale}
            young={young}
            onOpen={setIndex}
          />
        ) : task.kind === "scratch" ? (
          <ScratchTaskView key={task.id} task={task} mode={mode} passed={passed.has(task.id)} backupScope={backupScope} {...common} />
        ) : (
          <div className="h-full overflow-y-auto">
            <div className={`mx-auto px-5 py-10 ${young ? "max-w-3xl" : "max-w-2xl"}`}>
              <TaskHeader task={task} locale={locale} young={young} />
              {task.kind === "choice" ? (
                <ChoiceView key={task.id} task={task} {...common} />
              ) : task.kind === "order" ? (
                <OrderView key={task.id} task={task} {...common} />
              ) : task.kind === "match" ? (
                <MatchView key={task.id} task={task} {...common} />
              ) : (
                <LearnView key={task.id} task={task} passed={passed.has(task.id)} {...common} />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
    </ExplainContext.Provider>
  );
}

interface ViewProps {
  locale: Locale;
  young: boolean;
  onPassed: () => void;
  /** Called after every check that reached the grader, passed or not. */
  onTried: () => void;
  onNext: (() => void) | null;
  allDone: boolean;
}

function TaskHeader({ task, locale, young, compact }: { task: PublicTask; locale: Locale; young: boolean; compact?: boolean }) {
  const spoken = task.kind === "learn" ? (task as PublicLearnTask).body.map((b) => L(b, locale)).join(" ") : L(task.prompt, locale);
  return (
    <>
      <div className="flex items-start gap-3">
        <h2 className={`min-w-0 flex-1 font-semibold tracking-[-0.01em] ${young && !compact ? "text-[30px] leading-[36px]" : "text-[26px] leading-[32px]"}`}>
          {L(task.title, locale)}
        </h2>
        <ReadAloud text={`${L(task.title, locale)}. ${spoken}`} locale={locale} label={UI.listen} />
      </div>
      {task.kind !== "learn" && (
        <p className={`mt-3 ${young && !compact ? "text-[22px] leading-[32px]" : "text-[18px] leading-[28px]"}`}>{L(task.prompt, locale)}</p>
      )}
      {task.showMe && (
        <div className="mt-4">
          <ShowMe steps={task.showMe} locale={locale} />
        </div>
      )}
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
    if (res.status === 429) return { state: "error", message: UI.slowDown };
    if (!res.ok) return { state: "error", message: UI.network };
    const data = (await res.json()) as Verdict;
    return { state: "done", verdict: { passed: data.passed, feedback: data.feedback } };
  } catch {
    return { state: "error", message: UI.network };
  }
}

/** The task "explain it another way" may be asked about, or null when it is off here. */
const ExplainContext = createContext<string | null>(null);

/**
 * After a failed check: the same nudge in other words, from the AI gateway.
 * The server reads the failed attempt itself and falls back to the lesson's
 * hint on any trouble, so whatever comes back is safe to show.
 */
function ExplainMore({ check, locale }: { check: CheckState; locale: Locale }) {
  const taskId = useContext(ExplainContext);
  type State = { s: "idle" } | { s: "loading" } | { s: "shown"; text: string } | { s: "error"; message: Localized };
  const [held, hold] = useState<{ of: CheckState; locale: Locale; state: State } | null>(null);
  // Tied to the check it explains: a new check is a new mistake, and the old explanation no longer applies.
  const state: State = held && held.of === check && held.locale === locale ? held.state : { s: "idle" };
  const setState = (next: State) => hold({ of: check, locale, state: next });
  if (!taskId) return null;

  const ask = async () => {
    setState({ s: "loading" });
    try {
      const res = await fetch(`/api/primary/explain/${encodeURIComponent(taskId)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      if (res.status === 429) return setState({ s: "error", message: UI.slowDown });
      if (!res.ok) return setState({ s: "error", message: UI.network });
      const data = (await res.json()) as { text: string };
      setState({ s: "shown", text: data.text });
    } catch {
      setState({ s: "error", message: UI.network });
    }
  };

  if (state.s === "shown") {
    return (
      <p data-explain className="mt-3 flex items-start gap-2 rounded-xl bg-b-bg/60 px-4 py-3">
        <span aria-hidden>💡</span>
        <span>{state.text}</span>
      </p>
    );
  }
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={ask}
        disabled={state.s === "loading"}
        className="rounded-full border-2 border-b-border bg-b-elevated px-4 py-2 text-[16px] font-medium hover:border-b-fg/40 disabled:opacity-60"
      >
        💡 {L(state.s === "loading" ? UI.explaining : UI.explain, locale)}
      </button>
      {state.s === "error" && <p className="mt-2 text-[15px]">{L(state.message, locale)}</p>}
    </div>
  );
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
        <ExplainMore check={check} locale={locale} />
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

function ChoiceView({ task, locale, young, onPassed, onTried, onNext, allDone }: ViewProps & { task: PublicChoiceTask }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [check, setCheck] = useState<CheckState>({ state: "idle" });

  const submit = async () => {
    if (!picked) return;
    setCheck({ state: "checking" });
    const result = await postCheck(task.id, JSON.stringify({ answer: picked }), "application/json");
    setCheck(result);
    if (result.state === "done") onTried();
    if (result.state === "done" && result.verdict.passed) onPassed();
  };
  const locked = check.state === "done" && check.verdict.passed;
  /* All options pictured → big tiles a six-year-old can hit; otherwise a list. */
  const tiles = task.options.every((o) => o.picture);

  return (
    <div className="mt-6 flex flex-col gap-6">
      {task.code && (
        <div className="rounded-2xl border border-b-border bg-b-elevated p-5">
          <BlocksCode code={L(task.code, locale)} locale={locale} />
        </div>
      )}
      <div role="radiogroup" className={tiles ? "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" : "flex flex-col gap-3"}>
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
                "rounded-2xl border-2 transition-colors",
                tiles
                  ? "flex flex-col items-center gap-3 px-3 py-5 text-center"
                  : "flex items-center gap-4 px-5 py-4 text-left",
                young ? "text-[21px] leading-[28px]" : "text-[18px] leading-[26px]",
                on ? "border-b-blue bg-b-blue/8" : "border-b-border hover:border-b-fg/40",
                locked && !on ? "opacity-50" : "",
              ].join(" ")}
            >
              {o.picture && <PictureView picture={o.picture} size={tiles ? (young ? 96 : 80) : 44} />}
              <span>{L(o.label, locale)}</span>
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

function OrderView({ task, locale, young, onPassed, onTried, onNext, allDone }: ViewProps & { task: PublicOrderTask }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [check, setCheck] = useState<CheckState>({ state: "idle" });
  const byId = useMemo(() => new Map(task.steps.map((s) => [s.id, s])), [task.steps]);
  const locked = check.state === "done" && check.verdict.passed;
  const text = young ? "text-[21px]" : "text-[18px]";

  const submit = async () => {
    setCheck({ state: "checking" });
    const result = await postCheck(task.id, JSON.stringify({ answer: chosen }), "application/json");
    setCheck(result);
    if (result.state === "done") onTried();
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
                    `flex w-full items-center gap-4 rounded-2xl border-2 px-4 py-3 text-left ${text}`,
                    step ? "border-b-blue bg-b-blue/8" : "border-dashed border-b-border text-b-text-off",
                  ].join(" ")}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-b-fg/8 text-[15px] font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  {step ? <StepFace step={step} blocks={task.blocks} locale={locale} young={young} /> : "…"}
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
                  aria-label={task.blocks ? undefined : L(s.label, locale)}
                  className={`flex items-center gap-3 rounded-2xl border-2 border-b-border bg-b-elevated px-4 py-3 ${text} hover:border-b-fg/40`}
                >
                  <StepFace step={s} blocks={task.blocks} locale={locale} young={young} />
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

/** One step of an order task: its picture and words, or — for "put the blocks in order" — the real Scratch block. */
function StepFace({ step, blocks, locale, young }: { step: PublicOrderTask["steps"][number]; blocks?: boolean; locale: Locale; young: boolean }) {
  if (blocks) return <BlocksCode code={L(step.label, locale)} locale={locale} className="pointer-events-none" />;
  return (
    <>
      {step.picture && <PictureView picture={step.picture} size={young ? 44 : 36} className="shrink-0" />}
      <span>{L(step.label, locale)}</span>
    </>
  );
}

/* ------------------------------------------------------------------ match */

const PAIR_COLOURS = ["bg-b-blue", "bg-b-green", "bg-b-purple", "bg-b-warn-cta", "bg-b-fg"];

function MatchView({ task, locale, young, onPassed, onTried, onNext, allDone }: ViewProps & { task: PublicMatchTask }) {
  /** left id → right id */
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>(null);
  const [check, setCheck] = useState<CheckState>({ state: "idle" });
  const locked = check.state === "done" && check.verdict.passed;
  const colourOf = (leftId: string) => PAIR_COLOURS[task.left.findIndex((l) => l.id === leftId) % PAIR_COLOURS.length];
  const leftFor = (rightId: string) => Object.entries(pairs).find(([, r]) => r === rightId)?.[0];
  const text = young ? "text-[21px] leading-[28px]" : "text-[18px] leading-[26px]";

  const pickRight = (rightId: string) => {
    if (!active) return;
    const next = Object.fromEntries(Object.entries(pairs).filter(([l, r]) => l !== active && r !== rightId));
    next[active] = rightId;
    setPairs(next);
    setActive(task.left.find((l) => !(l.id in next))?.id ?? null);
    setCheck({ state: "idle" });
  };

  const submit = async () => {
    setCheck({ state: "checking" });
    const result = await postCheck(task.id, JSON.stringify({ answer: pairs }), "application/json");
    setCheck(result);
    if (result.state === "done") onTried();
    if (result.state === "done" && result.verdict.passed) onPassed();
  };

  return (
    <div className="mt-6 flex flex-col gap-6">
      <p className="text-[15px] font-semibold text-b-text-2">{L(UI.matchLeft, locale)}</p>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        <div className="flex flex-col gap-3">
          {task.left.map((l) => {
            const paired = l.id in pairs;
            return (
              <button
                key={l.id}
                type="button"
                disabled={locked}
                aria-pressed={active === l.id}
                onClick={() => setActive(l.id)}
                className={[
                  "flex min-h-[64px] items-center gap-3 rounded-2xl border-2 px-4 py-2 text-left",
                  text,
                  active === l.id ? "border-b-blue bg-b-blue/8" : "border-b-border hover:border-b-fg/40",
                ].join(" ")}
              >
                {l.picture && <PictureView picture={l.picture} size={young ? 56 : 44} />}
                <span className="min-w-0 flex-1">{L(l.label, locale)}</span>
                {paired && <span aria-hidden className={`size-4 shrink-0 rounded-full ${colourOf(l.id)}`} />}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-3">
          {task.right.map((r) => {
            const by = leftFor(r.id);
            return (
              <button
                key={r.id}
                type="button"
                disabled={locked || !active}
                onClick={() => pickRight(r.id)}
                className={[
                  "flex min-h-[64px] items-center gap-3 rounded-2xl border-2 px-4 py-2 text-left",
                  text,
                  by ? "border-b-fg/30 bg-b-fg/5" : "border-dashed border-b-border",
                  active ? "hover:border-b-blue" : "",
                ].join(" ")}
              >
                {by && <span aria-hidden className={`size-4 shrink-0 rounded-full ${colourOf(by)}`} />}
                <span className="min-w-0 flex-1">{L(r.label, locale)}</span>
              </button>
            );
          })}
        </div>
      </div>
      {Object.keys(pairs).length > 0 && !locked && (
        <button
          type="button"
          onClick={() => {
            setPairs({});
            setActive(null);
            setCheck({ state: "idle" });
          }}
          className="self-start text-[16px] text-b-text-2 underline"
        >
          {L(UI.reset, locale)}
        </button>
      )}
      <Feedback check={check} locale={locale} />
      <CheckOrNext
        check={check}
        canCheck={Object.keys(pairs).length === task.left.length}
        onCheck={submit}
        onNext={onNext}
        allDone={allDone}
        locale={locale}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ learn */

function LearnView({ task, locale, young, onPassed, onNext, allDone, passed }: ViewProps & { task: PublicLearnTask; passed: boolean }) {
  const [check, setCheck] = useState<CheckState>(passed ? { state: "done", verdict: { passed: true, feedback: null } } : { state: "idle" });
  const done = check.state === "done" && check.verdict.passed;
  const text = young ? "text-[22px] leading-[34px]" : "text-[19px] leading-[30px]";

  const understood = async () => {
    setCheck({ state: "checking" });
    const result = await postCheck(task.id, JSON.stringify({ answer: "understood" }), "application/json");
    setCheck(result);
    if (result.state === "done" && result.verdict.passed) onPassed();
  };

  return (
    <div className="mt-5 flex flex-col gap-6">
      <div className={`flex flex-col gap-4 ${text}`}>
        {task.body.map((p, i) => (
          <p key={i}>{L(p, locale)}</p>
        ))}
      </div>
      {task.pictures && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {task.pictures.map((p, i) => (
            <li key={i} className="flex flex-col items-center gap-2 rounded-2xl bg-b-fg/5 px-3 py-4 text-center">
              <PictureView picture={p.picture} size={young ? 88 : 72} />
              <span className="text-[16px] font-medium">{L(p.caption, locale)}</span>
            </li>
          ))}
        </ul>
      )}
      {task.code && (
        <div className="rounded-2xl border border-b-border bg-b-elevated p-5">
          <BlocksCode code={L(task.code, locale)} locale={locale} />
        </div>
      )}
      {done && onNext ? (
        <Button3D variant="ok" onClick={onNext}>
          {L(UI.next, locale)}
        </Button3D>
      ) : done && allDone ? (
        <p className="text-center text-[18px] font-semibold text-b-green">{L(UI.done, locale)}</p>
      ) : (
        <>
          {check.state === "error" && <Feedback check={check} locale={locale} />}
          <Button3D variant="ok" onClick={() => void understood()} busy={check.state === "checking"} busyLabel={L(UI.checking, locale)}>
            {L(UI.understood, locale)}
          </Button3D>
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- scratch */

function ScratchTaskView({
  task,
  locale,
  young,
  mode,
  passed,
  onPassed,
  onTried,
  onNext,
  allDone,
  backupScope,
}: ViewProps & { task: PublicScratchTask; mode: "learner" | "preview"; passed: boolean; backupScope: string | null }) {
  const editor = useRef<ScratchFrameHandle>(null);
  const [ready, setReady] = useState(false);
  const [check, setCheck] = useState<CheckState>({ state: "idle" });
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  /** The task column folds away on narrow monitors: the editor itself needs 1024 px. */
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    // Below 1272 px the column cannot fit beside a 1024 px editor: start folded (the child can open it).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a one-time layout decision that needs the real window
    if (window.innerWidth < 1272) setFolded(true);
  }, []);
  /** The latest project bytes we know of, so a language switch (which reloads the editor) loses nothing. */
  const latest = useRef<ArrayBuffer | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initialProject = useCallback(async () => {
    if (latest.current) return latest.current;
    if (mode === "learner") {
      const local = backupScope ? readBackup(backupScope, task.id) : null;
      // Unsynced work from a dropped connection is newer than anything the server has.
      if (local?.dirty) {
        setSave("offline");
        return local.bytes;
      }
      try {
        const res = await fetch(`/api/primary/project/${encodeURIComponent(task.id)}`, { cache: "no-store" });
        if (res.status === 200) return res.arrayBuffer();
        if (res.status === 204) return new TextEncoder().encode(task.starterJson).buffer as ArrayBuffer;
      } catch {
        /* offline: fall through to the copy */
      }
      if (local) return local.bytes;
    }
    return new TextEncoder().encode(task.starterJson).buffer as ArrayBuffer;
  }, [mode, task.id, task.starterJson, backupScope]);

  const sync = useCallback(
    async (bytes: ArrayBuffer) => {
      const res = await fetch(`/api/primary/project/${encodeURIComponent(task.id)}`, {
        method: "PUT",
        headers: { "content-type": "application/x.scratch.sb3" },
        body: bytes,
      }).catch(() => null);
      if (res?.ok) {
        if (backupScope) markSynced(backupScope, task.id);
        setSave("saved");
        return true;
      }
      setSave(backupScope ? "offline" : "idle");
      return false;
    },
    [task.id, backupScope],
  );

  const persist = useCallback(async () => {
    if (!editor.current) return;
    const bytes = await editor.current.getProject();
    latest.current = bytes;
    if (mode !== "learner") return;
    setSave("saving");
    if (backupScope) writeBackup(backupScope, task.id, bytes, true);
    await sync(bytes);
  }, [mode, task.id, backupScope, sync]);

  /* While a copy is unsynced: retry every 10 s and as soon as the browser is back online. */
  useEffect(() => {
    if (save !== "offline" || !backupScope) return;
    const retry = () => {
      const local = readBackup(backupScope, task.id);
      if (local?.dirty) void sync(local.bytes);
    };
    const timer = window.setInterval(retry, 10_000);
    window.addEventListener("online", retry);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", retry);
    };
  }, [save, backupScope, task.id, sync]);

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

  const fileInput = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState(false);

  /** Save the project as a file — the same .sb3 Scratch itself writes. */
  const download = async () => {
    if (!editor.current) return;
    const bytes = await editor.current.getProject();
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/x.scratch.sb3" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${L(task.title, locale)}.sb3`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /** Open a saved .sb3 into this task; it autosaves like any edit. */
  const upload = async (file: File | undefined) => {
    if (!file || !editor.current) return;
    setFileError(false);
    try {
      await editor.current.load(await file.arrayBuffer());
      onChanged();
    } catch {
      setFileError(true);
    }
  };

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
    if (result.state === "done") onTried();
    if (result.state === "done" && result.verdict.passed) onPassed();
  };

  if (folded) {
    return (
      <div className="flex h-full min-h-0">
        <aside className="flex w-14 shrink-0 flex-col items-center gap-3 border-r border-b-border py-3">
          <button
            type="button"
            onClick={() => setFolded(false)}
            aria-label={L(UI.showTask, locale)}
            title={L(UI.showTask, locale)}
            className="flex size-11 items-center justify-center rounded-full bg-b-fg/8 text-[20px] hover:bg-b-fg/15"
          >
            📋
          </button>
          <button
            type="button"
            disabled={!ready || check.state === "checking"}
            onClick={() => {
              setFolded(false);
              void submit();
            }}
            aria-label={L(UI.check, locale)}
            title={L(UI.check, locale)}
            className="flex size-11 items-center justify-center rounded-full bg-b-green text-[20px] text-b-on-fill disabled:opacity-40"
          >
            ✓
          </button>
        </aside>
        <ScratchFrame ref={editor} locale={locale} initialProject={initialProject} onChanged={onChanged} onReady={() => setReady(true)} className="min-w-0 flex-1" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <aside
        className="flex shrink-0 flex-col gap-5 overflow-y-auto border-r border-b-border p-5 max-[1300px]:gap-4 max-[1300px]:p-4"
        /* Scratch's editor will not draw below 1024 px, so the column gives way first: full width on a wide
           screen, down to 240 px on a 1280 school monitor, and on anything narrower it folds (button above). */
        style={{ width: `clamp(240px, calc(100vw - 1032px), ${young ? 380 : 340}px)` }}
      >
        <div className="-mt-1 -mb-2 flex justify-end">
          <button type="button" onClick={() => setFolded(true)} className="text-[13px] font-medium text-b-text-2 hover:text-b-fg">
            {L(UI.hideTask, locale)} ◀
          </button>
        </div>
        <TaskHeader task={task} locale={locale} young={young} compact />
        {passed && check.state === "idle" && (
          <p className="text-[15px] font-medium text-b-green">✓ {L(UI.passed, locale)}</p>
        )}
        <Feedback check={check} locale={locale} />
        {/* Sticky: on a 720 px monitor the task text pushes the column past the fold, and Check must stay in reach. */}
        <div className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-3 bg-b-bg px-5 pt-3 pb-1 max-[1300px]:-mx-4 max-[1300px]:px-4">
          <CheckOrNext
            check={check}
            canCheck={ready}
            onCheck={submit}
            onNext={onNext}
            allDone={allDone}
            locale={locale}
          />
          <div className="flex gap-2">
            <button type="button" disabled={!ready} onClick={() => void download()} className="flex-1 rounded-xl bg-b-fg/6 px-2 py-2 text-[13px] font-medium hover:bg-b-fg/12 disabled:opacity-50">
              {L(UI.download, locale)}
            </button>
            <button type="button" disabled={!ready} onClick={() => fileInput.current?.click()} className="flex-1 rounded-xl bg-b-fg/6 px-2 py-2 text-[13px] font-medium hover:bg-b-fg/12 disabled:opacity-50">
              {L(UI.upload, locale)}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".sb3,application/x.scratch.sb3"
              className="hidden"
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          {fileError && <p className="text-center text-[13px] text-b-warn-cta">{L(UI.badFile, locale)}</p>}
          {mode === "learner" && save !== "idle" && (
            <p role="status" className={`text-center text-[13px] ${save === "offline" ? "font-medium text-b-warn" : "text-b-text-2"}`}>
              {L(save === "saving" ? UI.saving : save === "offline" ? UI.offlineSaved : UI.saved, locale)}
            </p>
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

/* ----------------------------------------------------------- mock review */

/**
 * The end of a mock test: per objective, how each of its tasks went, and
 * where to go back to. It is the child's own review — no marks, no points;
 * "with the 3rd try" is a fact about practice, not a grade.
 */
function MockReview({
  lesson,
  passed,
  tries,
  revisit,
  objectiveNames,
  locale,
  young,
  onOpen,
}: {
  lesson: PublicLesson;
  passed: Set<string>;
  tries: Record<string, number>;
  revisit: Record<string, { id: string; title: Localized }>;
  objectiveNames: Record<string, Localized>;
  locale: Locale;
  young: boolean;
  onOpen: (index: number) => void;
}) {
  const status = (id: string) => {
    const n = tries[id] ?? 0;
    if (passed.has(id)) return n <= 1 ? { icon: "✅", text: L(UI.firstTry, locale), clean: true, done: true } : { icon: "✅", text: `${L(UI.afterTries, locale)}${n}`, clean: false, done: true };
    return n > 0 ? { icon: "🔁", text: L(UI.notYet, locale), clean: false, done: false, tried: true } : { icon: "○", text: L(UI.notStarted, locale), clean: false, done: false, tried: false };
  };
  /*
   * One verdict per objective, from what the child did — never from what they
   * have not done yet. Solved after a hint is a success, said plainly; only a
   * task tried and not solved asks for the lesson again.
   */
  const verdict = (ids: string[]) => {
    const all = ids.map(status);
    if (all.every((s) => s.clean)) return { label: UI.mastered, tone: "bg-b-green/15 text-b-green", back: false };
    if (all.some((s) => !s.done && s.tried)) return { label: UI.practise, tone: "bg-b-warn-cta/20", back: true };
    if (all.every((s) => !s.done)) return { label: UI.untouched, tone: "border border-b-border text-b-text-2", back: false };
    if (all.every((s) => s.done)) return { label: UI.withTries, tone: "bg-b-blue/15 text-b-blue", back: true };
    return { label: UI.untouched, tone: "border border-b-border text-b-text-2", back: false };
  };
  const graded = lesson.tasks.filter((t) => t.kind !== "learn");

  return (
    <div className="h-full overflow-y-auto">
      <div className={`mx-auto px-5 py-10 ${young ? "max-w-3xl" : "max-w-2xl"}`}>
        <h2 className={`font-semibold tracking-[-0.01em] ${young ? "text-[30px] leading-[36px]" : "text-[26px] leading-[32px]"}`}>
          {L(UI.reviewTitle, locale)}
        </h2>
        <p className="mt-3 text-[18px] leading-[28px] text-b-text-2">{L(UI.reviewIntro, locale)}</p>
        <ul className="mt-8 flex flex-col gap-4">
          {lesson.objectives.map((code) => {
            const tasks = graded.filter((t) => t.objective === code);
            if (tasks.length === 0) return null;
            const v = verdict(tasks.map((t) => t.id));
            const back = revisit[code];
            return (
              <li key={code} className="rounded-2xl border border-b-border p-5">
                <div className="flex items-start gap-3">
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${v.tone}`}>
                    {L(v.label, locale)}
                  </span>
                  <p className="min-w-0 flex-1 text-[16px] leading-[24px]">
                    {objectiveNames[code] ? L(objectiveNames[code], locale) : code}
                  </p>
                </div>
                <ul className="mt-3 flex flex-col gap-2">
                  {tasks.map((t) => {
                    const s = status(t.id);
                    return (
                      <li key={t.id} className="flex items-center gap-3 text-[16px]">
                        <span aria-hidden className="w-6 text-center">{s.icon}</span>
                        <span className="min-w-0 flex-1">{L(t.title, locale)} <span className="text-b-text-2">— {s.text}</span></span>
                        {!s.clean && (
                          <button type="button" onClick={() => onOpen(lesson.tasks.indexOf(t))} className="shrink-0 text-[14px] font-medium text-b-blue underline">
                            {L(UI.openTask, locale)}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {v.back && back && (
                  <Link href={`/primary/${back.id}`} className="mt-3 inline-block text-[15px] font-medium text-b-blue underline">
                    {L(UI.backToLesson, locale)}: {L(back.title, locale)}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
