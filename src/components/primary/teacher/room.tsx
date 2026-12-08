"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import type { Localized } from "@schools/primary/content/types";
import { PrintCards, PrintPoster, type PrintedCard } from "./print";
import { LearnerPanel } from "./learner";
import { difficult, objectiveShares, taskStats } from "@schools/primary/analytics";

/**
 * The primary teacher's room: classes 1–5, who is doing what right now,
 * lessons to open and close, learners and their sign-in cards, objectives
 * (ЦО) of the KTP, difficult tasks, CSV. Written for a teacher, not an
 * engineer: every action says what it does in the button, and anything that
 * cannot be undone asks first.
 */

export interface ClassOption {
  classId: string;
  name: string;
  grade: number;
  learners: number;
}

interface Lesson {
  id: string;
  ktp: [number, number];
  date: string;
  title: Localized;
  kind: "lesson" | "review" | "mock";
  objectives: string[];
  tasks: { id: string; kind: string; objective: string; title: Localized }[];
}
interface Learner {
  userId: string;
  displayName: string;
  username: string;
  hasCard: boolean;
  cardIssuedAt: string | null;
  locked: boolean;
}
interface Cell {
  userId: string;
  taskId: string;
  tries: number;
  passed: boolean;
  triesToPass: number | null;
}
interface Payload {
  grade: number | null;
  lessons: Lesson[];
  objectives: { code: string; text: Localized }[];
  roster: { userId: string; displayName: string }[];
  cells: Cell[];
  learners: Learner[];
  door: string | null;
  closed: string[];
  at: string;
}

type Tab = "progress" | "lessons" | "learners" | "objectives" | "ktp";
const TABS: { id: Tab; label: string }[] = [
  { id: "progress", label: "Прогресс" },
  { id: "lessons", label: "Уроки" },
  { id: "learners", label: "Ученики и вход" },
  { id: "objectives", label: "Цели обучения" },
  { id: "ktp", label: "Соответствие КТП" },
];

export interface KtpView {
  grade: number;
  ktp: [number, number];
  date: string;
  label: string;
  expected: string[];
  lessons: { id: string; title: string; date: string; kind: string }[];
  evidence: Record<string, { tasks: number; scratch: number }>;
  missing: string[];
  dateMatches: boolean;
}
const KIND: Record<string, string> = { scratch: "Scratch", choice: "Вопрос", order: "Порядок", match: "Пары", learn: "Объяснение" };
const POLL_MS = 15_000;

const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}

function Button({ children, tone = "plain", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "plain" | "primary" | "danger" }) {
  const cls =
    tone === "primary"
      ? "bg-b-blue text-b-on-fill hover:bg-b-blue-2"
      : tone === "danger"
        ? "bg-b-warn-fill/20 text-b-warn hover:bg-b-warn-fill/30"
        : "bg-b-fg/8 hover:bg-b-fg/15";
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold whitespace-nowrap disabled:opacity-40 ${cls} ${rest.className ?? ""}`}
    >
      {children}
    </button>
  );
}

/* ================================================================== room */

export function PrimaryRoom({ classes, isAdmin, hasOther, ktp }: { classes: ClassOption[]; isAdmin: boolean; hasOther: boolean; ktp: KtpView[] }) {
  const router = useRouter();
  const search = useSearchParams();
  const asked = search.get("class");
  const classId = classes.find((c) => c.classId === asked)?.classId ?? classes[0]?.classId ?? null;
  const tab = (TABS.find((t) => t.id === search.get("tab"))?.id ?? "progress") as Tab;
  const [creating, setCreating] = useState(classes.length === 0);

  const go = (patch: { class?: string; tab?: Tab }) => {
    const p = new URLSearchParams(search.toString());
    if (patch.class) p.set("class", patch.class);
    if (patch.tab) p.set("tab", patch.tab);
    p.delete("learner");
    router.replace(`/teacher/primary?${p.toString()}`, { scroll: false });
  };

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    window.location.replace("/login");
  };

  const current = classes.find((c) => c.classId === classId) ?? null;

  return (
    <div className="min-h-dvh bg-b-bg font-b-sans text-b-fg">
      <header className="sticky top-0 z-30 border-b border-b-border bg-b-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <p className="text-[16px] font-semibold">Scratch · начальная школа{isAdmin ? " · директор" : ""}</p>
          <nav aria-label="Классы" className="flex flex-1 flex-wrap items-center gap-1.5">
            {classes.map((c) => (
              <button
                key={c.classId}
                type="button"
                onClick={() => {
                  setCreating(false);
                  go({ class: c.classId });
                }}
                aria-current={c.classId === classId && !creating ? "page" : undefined}
                className={`h-9 rounded-full px-4 text-[15px] font-semibold ${
                  c.classId === classId && !creating ? "bg-b-fg text-b-bg" : "bg-b-fg/8 hover:bg-b-fg/15"
                }`}
              >
                {c.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCreating(true)}
              aria-current={creating ? "page" : undefined}
              className={`h-9 rounded-full border border-dashed border-b-border px-4 text-[14px] font-semibold ${creating ? "bg-b-fg text-b-bg" : "hover:bg-b-fg/8"}`}
            >
              + Новый класс
            </button>
          </nav>
          <div className="flex items-center gap-2">
            {hasOther && (
              <Link href="/teacher" className="text-[14px] text-b-text-2 underline">
                Кабинет 9 класса
              </Link>
            )}
            <Button onClick={() => void signOut()}>Выйти</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 pb-16">
        {creating || !current ? (
          <CreateClass
            onCreated={(id) => {
              setCreating(false);
              router.replace(`/teacher/primary?class=${encodeURIComponent(id)}&tab=learners`);
              router.refresh();
            }}
            onCancel={classes.length ? () => setCreating(false) : undefined}
          />
        ) : (
          <ClassView key={current.classId} cls={current} tab={tab} onTab={(t) => go({ tab: t })} ktp={ktp.filter((r) => r.grade === current.grade)} />
        )}
      </main>
    </div>
  );
}

/* ========================================================== create class */

function CreateClass({ onCreated, onCancel }: { onCreated: (classId: string) => void; onCancel?: () => void }) {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<number | null>(null);
  const [names, setNames] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = names.split(/[\n,;]+/).filter((s) => s.trim()).length;

  const submit = async () => {
    if (!name.trim() || !grade) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ classId: string }>("/api/primary/classes", { method: "POST", body: JSON.stringify({ name, grade, names }) });
      onCreated(r.classId);
    } catch {
      setError("Не получилось создать класс. Проверьте название и список и попробуйте ещё раз.");
      setBusy(false);
    }
  };

  return (
    <section className="max-w-2xl py-8">
      <h1 className="text-[24px] font-semibold">Новый класс</h1>
      <label className="mt-6 block text-[15px] font-semibold" htmlFor="cls-name">
        Название
      </label>
      <input
        id="cls-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="например, 2Б"
        maxLength={32}
        className="mt-2 h-11 w-60 rounded-xl border border-b-border bg-b-elevated px-3 text-[16px]"
      />
      <p className="mt-5 text-[15px] font-semibold">Какой класс по программе</p>
      <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Класс по программе">
        {[1, 2, 3, 4, 5].map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={grade === g}
            onClick={() => setGrade(g)}
            className={`size-11 rounded-full text-[17px] font-semibold ${grade === g ? "bg-b-fg text-b-bg" : "bg-b-fg/8 hover:bg-b-fg/15"}`}
          >
            {g}
          </button>
        ))}
      </div>
      <label className="mt-5 block text-[15px] font-semibold" htmlFor="cls-names">
        Ученики — по одному на строку
      </label>
      <p className="mt-1 text-[13px] text-b-text-2">Можно вставить столбец из Excel. Добавить учеников можно и позже.</p>
      <textarea
        id="cls-names"
        value={names}
        onChange={(e) => setNames(e.target.value)}
        rows={8}
        placeholder={"Алихан Серіков\nМария Ким\n…"}
        className="mt-2 w-full max-w-md rounded-xl border border-b-border bg-b-elevated p-3 text-[15px] leading-[22px]"
      />
      {error && <p className="mt-3 text-[14px] text-b-warn">{error}</p>}
      <div className="mt-5 flex gap-2">
        <Button tone="primary" disabled={busy || !name.trim() || !grade} onClick={() => void submit()}>
          Создать класс{count ? ` и добавить ${count} уч.` : ""}
        </Button>
        {onCancel && <Button onClick={onCancel}>Отмена</Button>}
      </div>
    </section>
  );
}

/* ============================================================ class view */

function ClassView({ cls, tab, onTab, ktp }: { cls: ClassOption; tab: Tab; onTab: (t: Tab) => void; ktp: KtpView[] }) {
  const search = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<Payload | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const learnerId = search.get("learner");

  const load = useCallback(async () => {
    try {
      setData(await api<Payload>(`/api/primary/class/${encodeURIComponent(cls.classId)}`));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [cls.classId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount and on every change; the result is the state
    void load();
  }, [load, version]);

  /* Live: every 15 s while the tab is visible; at once when it comes back. */
  useEffect(() => {
    const tick = () => document.visibilityState === "visible" && void load();
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [load]);

  const openLearner = (userId: string | null) => {
    const p = new URLSearchParams(search.toString());
    if (userId) p.set("learner", userId);
    else p.delete("learner");
    router.replace(`/teacher/primary?${p.toString()}`, { scroll: false });
  };

  if (!data) {
    return <p className="py-10 text-[15px] text-b-text-2">{failed ? "Не удалось загрузить класс. Проверьте интернет — страница попробует снова сама." : "Загрузка…"}</p>;
  }
  const refresh = () => setVersion((v) => v + 1);
  const learner = learnerId ? data.roster.find((r) => r.userId === learnerId) : undefined;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-5">
        <h1 className="text-[24px] font-semibold">
          {cls.name} <span className="text-b-text-2">· {data.grade} класс · 3 четверть</span>
        </h1>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <span className="text-[13px] text-b-text-2" aria-live="polite">
            {failed ? "нет связи, показаны данные на " : "обновлено "}
            {fmtTime(data.at)}
          </span>
          <Link href={`/primary?grade=${data.grade}`} className="inline-flex h-9 items-center rounded-full bg-b-fg/8 px-4 text-[14px] font-semibold hover:bg-b-fg/15">
            👁 Уроки глазами ученика
          </Link>
          <a
            href={`/api/primary/class/${encodeURIComponent(cls.classId)}/export`}
            className="inline-flex h-9 items-center rounded-full bg-b-fg/8 px-4 text-[14px] font-semibold hover:bg-b-fg/15"
          >
            ⬇ Результаты практики (CSV)
          </a>
        </div>
      </div>

      <nav aria-label="Разделы" className="mt-4 flex gap-1 border-b border-b-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-[15px] font-semibold ${tab === t.id ? "border-b-fg" : "border-transparent text-b-text-2 hover:text-b-fg"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "progress" && <Progress data={data} onLearner={openLearner} />}
      {tab === "lessons" && <Lessons classId={cls.classId} data={data} onChanged={refresh} />}
      {tab === "learners" && <Learners classId={cls.classId} className={cls.name} data={data} onChanged={refresh} onLearner={openLearner} />}
      {tab === "objectives" && <Objectives data={data} />}
      {tab === "ktp" && <KtpCoverage rows={ktp} grade={cls.grade} />}

      {learner && (
        <LearnerPanel
          classId={cls.classId}
          learner={learner}
          lessons={data.lessons}
          onClose={() => openLearner(null)}
        />
      )}
    </>
  );
}

/* ============================================================== progress */

function Progress({ data, onLearner }: { data: Payload; onLearner: (id: string) => void }) {
  const stats = useMemo(() => taskStats(data.lessons, data.cells), [data]);
  const hard = difficult(stats);
  const cell = useMemo(() => new Map(data.cells.map((c) => [`${c.userId}:${c.taskId}`, c])), [data.cells]);
  const started = data.lessons.filter((l) => l.tasks.some((t) => data.cells.some((c) => c.taskId === t.id)));
  const [lessonId, setLessonId] = useState<string | null>(null);
  const lesson = data.lessons.find((l) => l.id === lessonId) ?? started[started.length - 1] ?? data.lessons[0];
  const roster = data.roster;

  if (roster.length === 0) return <Empty text="В классе пока нет учеников. Добавьте их в разделе «Ученики и вход»." />;

  const lessonDone = (userId: string, l: Lesson) => l.tasks.every((t) => cell.get(`${userId}:${t.id}`)?.passed);

  return (
    <div className="mt-5 grid gap-6 xl:grid-cols-[1fr_340px]">
      <section className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[14px] font-semibold" htmlFor="pick-lesson">
            Урок
          </label>
          <select
            id="pick-lesson"
            value={lesson?.id}
            onChange={(e) => setLessonId(e.target.value)}
            className="h-9 max-w-full rounded-xl border border-b-border bg-b-elevated px-2 text-[14px]"
          >
            {data.lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {fmtDate(l.date)} · уроки {l.ktp[0]}–{l.ktp[1]} · {l.title.ru}
                {data.closed.includes(l.id) ? " (закрыт)" : ""}
              </option>
            ))}
          </select>
        </div>
        {lesson && (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-b-border">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="text-left align-bottom">
                  <th className="sticky left-0 z-10 bg-b-bg px-3 py-2 font-medium text-b-text-2">Ученик</th>
                  {lesson.tasks.map((t, i) => (
                    <th key={t.id} className="min-w-[84px] px-1.5 py-2 text-center font-medium">
                      <span className="block text-[13px] leading-[16px]">
                        {i + 1}. {t.title.ru}
                      </span>
                      <span className="block text-[11px] font-normal text-b-text-2 tabular-nums">
                        {KIND[t.kind] ?? t.kind} · {t.objective}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roster.map((r) => (
                  <tr key={r.userId} className="border-t border-b-border">
                    <td className="sticky left-0 z-10 bg-b-bg px-3 py-1.5 whitespace-nowrap">
                      <button type="button" onClick={() => onLearner(r.userId)} className="text-left font-medium hover:text-b-blue hover:underline">
                        {lessonDone(r.userId, lesson) ? "✅ " : ""}
                        {r.displayName}
                      </button>
                    </td>
                    {lesson.tasks.map((t) => (
                      <td key={t.id} className="px-1.5 py-1.5 text-center tabular-nums">
                        <Mark c={cell.get(`${r.userId}:${t.id}`)} />
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t border-b-border text-b-text-2">
                  <td className="sticky left-0 z-10 bg-b-bg px-3 py-1.5">Выполнили</td>
                  {lesson.tasks.map((t) => {
                    const s = stats.find((x) => x.task.id === t.id);
                    return (
                      <td key={t.id} className="px-1.5 py-1.5 text-center tabular-nums">
                        {s?.passed ?? 0}/{roster.length}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-[13px] leading-[18px] text-b-text-2">
          ✓2 — выполнил со 2-й попытки · 3× — три попытки, пока не получилось · — не начинал. Нажмите на имя — история попыток и проекты.
          Таблица обновляется сама каждые 15 секунд.
        </p>
      </section>

      <aside className="min-w-0">
        <h2 className="text-[16px] font-semibold">Сложные задания</h2>
        <p className="mt-1 text-[13px] text-b-text-2">Где меньше 70% справились или в среднем 2,5+ попытки.</p>
        {hard.length === 0 ? (
          <p className="mt-3 text-[14px] text-b-text-2">Пока ничего не выделяется.</p>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {hard.map((s) => (
              <li key={s.task.id} className="rounded-2xl border border-b-border p-3">
                <p className="text-[14px] font-semibold">{s.task.title.ru}</p>
                <p className="text-[12px] text-b-text-2">
                  {fmtDate(s.lesson.date)} · {s.lesson.title.ru} · ЦО {s.task.objective}
                </p>
                <div className="mt-2 flex items-center gap-2 text-[13px] tabular-nums">
                  <Bar value={s.passed / s.tried} />
                  <span>
                    {s.passed}/{s.tried}
                  </span>
                  <span className="text-b-text-2">· ~{s.avgTries.toFixed(1)} поп.</span>
                </div>
                <Link href={`/primary/${s.lesson.id}`} className="mt-1 inline-block text-[13px] text-b-blue underline">
                  Открыть задание
                </Link>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  );
}

function Mark({ c }: { c: Cell | undefined }) {
  if (!c) return <span className="text-b-text-off">—</span>;
  if (c.passed)
    return (
      <span className="inline-flex min-w-[44px] justify-center rounded-full bg-b-green/15 px-2 py-0.5 font-medium text-b-green" title={`Выполнено с ${c.triesToPass}-й попытки`}>
        ✓{c.triesToPass}
      </span>
    );
  return (
    <span className="inline-flex min-w-[44px] justify-center rounded-full bg-b-warn-fill/20 px-2 py-0.5" title={`${c.tries} попыток, пока не выполнено`}>
      {c.tries}×
    </span>
  );
}

function Bar({ value, wide }: { value: number; wide?: boolean }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <span className={`inline-block h-2.5 overflow-hidden rounded-full bg-b-fg/10 ${wide ? "w-40" : "w-24"}`} role="img" aria-label={`${pct}%`}>
      <span className={`block h-full rounded-full ${pct >= 70 ? "bg-b-green" : pct >= 40 ? "bg-b-warn-fill" : "bg-b-warn"}`} style={{ width: `${pct}%` }} />
    </span>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="mt-8 max-w-xl text-[15px] leading-[22px] text-b-text-2">{text}</p>;
}

/* =============================================================== lessons */

function Lessons({ classId, data, onChanged }: { classId: string; data: Payload; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const cell = useMemo(() => new Map(data.cells.map((c) => [`${c.userId}:${c.taskId}`, c])), [data.cells]);
  const toggle = async (lessonId: string, open: boolean) => {
    setBusy(lessonId);
    try {
      await api(`/api/primary/class/${encodeURIComponent(classId)}/lessons/${encodeURIComponent(lessonId)}`, { method: "PUT", body: JSON.stringify({ open }) });
      onChanged();
    } finally {
      setBusy(null);
    }
  };
  return (
    <section className="mt-5">
      <p className="max-w-3xl text-[14px] leading-[20px] text-b-text-2">
        Закрытый урок ученики видят с замком и открыть не могут. Уроки по КТП, даты — из КТП школы. Пробные тесты — только тренировка, без оценок.
      </p>
      <ol className="mt-4 flex flex-col gap-2">
        {data.lessons.map((l) => {
          const open = !data.closed.includes(l.id);
          const done = data.roster.filter((r) => l.tasks.every((t) => cell.get(`${r.userId}:${t.id}`)?.passed)).length;
          return (
            <li key={l.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border px-4 py-3 ${open ? "border-b-border" : "border-dashed border-b-border opacity-80"}`}>
              <div className="w-28 shrink-0 text-[13px] text-b-text-2 tabular-nums">
                {fmtDate(l.date)}
                <br />
                уроки {l.ktp[0]}–{l.ktp[1]}
              </div>
              <div className="min-w-[220px] flex-1">
                <p className="text-[15px] font-semibold">
                  {l.kind === "mock" && <span className="mr-2 rounded-full bg-b-purple/15 px-2 py-0.5 text-[12px] text-b-purple">пробный тест</span>}
                  {l.kind === "review" && <span className="mr-2 rounded-full bg-b-fg/8 px-2 py-0.5 text-[12px]">повторение</span>}
                  {l.title.ru}
                </p>
                <p className="text-[12px] text-b-text-2">
                  ЦО {l.objectives.join(", ")} · {l.tasks.length} заданий
                </p>
              </div>
              <div className="flex items-center gap-2 text-[13px] tabular-nums">
                <Bar value={data.roster.length ? done / data.roster.length : 0} />
                <span className="w-14">
                  {done}/{data.roster.length}
                </span>
              </div>
              <Link href={`/primary/${l.id}`} className="text-[14px] text-b-blue underline">
                Предпросмотр
              </Link>
              <label className="flex cursor-pointer items-center gap-2 text-[14px] font-semibold">
                <input type="checkbox" checked={open} disabled={busy === l.id} onChange={(e) => void toggle(l.id, e.target.checked)} className="size-5 accent-[var(--color-b-green)]" />
                {open ? "Открыт" : "Закрыт"}
              </label>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ============================================================== learners */

function Learners({
  classId,
  className,
  data,
  onChanged,
  onLearner,
}: {
  classId: string;
  className: string;
  data: Payload;
  onChanged: () => void;
  onLearner: (id: string) => void;
}) {
  const base = `/api/primary/class/${encodeURIComponent(classId)}`;
  const [names, setNames] = useState("");
  const [busy, setBusy] = useState(false);
  const [cards, setCards] = useState<PrintedCard[] | null>(null);
  const [poster, setPoster] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      onChanged();
    } catch {
      window.alert("Не получилось. Проверьте интернет и попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };
  const issue = (body: { userIds?: string[]; onlyMissing?: boolean }) =>
    run(async () => {
      const r = await api<{ cards: PrintedCard[] }>(`${base}/cards`, { method: "POST", body: JSON.stringify(body) });
      if (r.cards.length) setCards(r.cards);
    });

  const withCard = data.learners.filter((l) => l.hasCard).length;
  const missing = data.learners.length - withCard;

  return (
    <section className="mt-5 grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-[16px] font-semibold">
            Ученики · {data.learners.length} · с карточкой {withCard}
          </h2>
          <Button tone="primary" disabled={busy || missing === 0} onClick={() => void issue({ onlyMissing: true })}>
            🖨 Карточки новым ({missing})
          </Button>
          <Button
            disabled={busy || data.learners.length === 0}
            onClick={() => {
              if (window.confirm("Напечатать новые карточки всему классу? Все старые карточки и картинки перестанут работать.")) void issue({});
            }}
          >
            Перевыпустить все
          </Button>
        </div>
        {data.learners.length === 0 ? (
          <Empty text="Учеников пока нет. Вставьте список справа." />
        ) : (
          <table className="mt-3 w-full border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-b-text-2">
                <th className="py-2 pr-3 font-medium">Ученик</th>
                <th className="py-2 pr-3 font-medium">Карточка</th>
                <th className="py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {data.learners.map((l) => (
                <tr key={l.userId} className="border-t border-b-border">
                  <td className="py-2 pr-3">
                    <button type="button" onClick={() => onLearner(l.userId)} className="text-left font-medium hover:text-b-blue hover:underline">
                      {l.displayName}
                    </button>
                  </td>
                  <td className="py-2 pr-3 text-[13px]">
                    {l.locked ? (
                      <span className="text-b-warn">🔒 заблокирована (много ошибок)</span>
                    ) : l.hasCard ? (
                      <span className="text-b-text-2">есть, с {new Date(l.cardIssuedAt!).toLocaleDateString("ru-RU")}</span>
                    ) : (
                      <span className="text-b-text-2">нет</span>
                    )}
                  </td>
                  <td className="py-2">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {l.locked && (
                        <Button disabled={busy} onClick={() => void run(() => api(`${base}/learners/${l.userId}`, { method: "POST", body: JSON.stringify({ action: "unlock" }) }).then(() => {}))}>
                          Разблокировать
                        </Button>
                      )}
                      <Button
                        disabled={busy}
                        onClick={() => {
                          if (!l.hasCard || window.confirm(`Новая карточка для «${l.displayName}»? Старая перестанет работать.`)) void issue({ userIds: [l.userId] });
                        }}
                      >
                        {l.hasCard ? "Новая карточка" : "Карточка"}
                      </Button>
                      <Button
                        tone="danger"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Убрать «${l.displayName}» из класса? Карточка перестанет работать, выполненные задания сохранятся.`))
                            void run(() => api(`${base}/learners/${l.userId}`, { method: "DELETE" }).then(() => {}));
                        }}
                      >
                        Убрать
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <div className="rounded-2xl border border-b-border p-4">
          <h2 className="text-[16px] font-semibold">Вход класса по картинкам</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-b-text-2">
            Ссылка для доски: ребёнок выбирает своё имя и нажимает три картинки со своей карточки. Пароля у класса нет.
          </p>
          {data.door ? (
            <>
              <p className="mt-3 rounded-xl bg-b-fg/5 px-3 py-2 font-mono text-[13px] break-all">
                {origin}/class/{data.door}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => setPoster(true)}>🖨 Плакат с QR</Button>
                <Button
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Сменить ссылку? Старая ссылка и плакат перестанут работать.")) void run(() => api(`${base}/door`, { method: "POST", body: JSON.stringify({ open: true }) }).then(() => {}));
                  }}
                >
                  Сменить ссылку
                </Button>
                <Button tone="danger" disabled={busy} onClick={() => void run(() => api(`${base}/door`, { method: "POST", body: JSON.stringify({ open: false }) }).then(() => {}))}>
                  Закрыть вход
                </Button>
              </div>
            </>
          ) : (
            <div className="mt-3">
              <p className="text-[13px] text-b-text-2">Вход по картинкам закрыт. По QR-карточке войти можно всегда.</p>
              <Button tone="primary" className="mt-2" disabled={busy} onClick={() => void run(() => api(`${base}/door`, { method: "POST", body: JSON.stringify({ open: true }) }).then(() => {}))}>
                Открыть вход по картинкам
              </Button>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-b-border p-4">
          <h2 className="text-[16px] font-semibold">Добавить учеников</h2>
          <p className="mt-1 text-[13px] text-b-text-2">По одному имени на строку. Карточки потом — кнопкой «Карточки новым».</p>
          <textarea
            value={names}
            onChange={(e) => setNames(e.target.value)}
            rows={5}
            aria-label="Имена учеников"
            className="mt-2 w-full rounded-xl border border-b-border bg-b-elevated p-2 text-[14px] leading-[20px]"
          />
          <Button
            tone="primary"
            className="mt-2"
            disabled={busy || !names.trim()}
            onClick={() =>
              void run(async () => {
                await api(`${base}/learners`, { method: "POST", body: JSON.stringify({ names }) });
                setNames("");
              })
            }
          >
            Добавить
          </Button>
        </div>
      </div>

      {cards && <PrintCards cards={cards} className={className} origin={origin} onClose={() => setCards(null)} />}
      {poster && data.door && <PrintPoster door={data.door} className={className} origin={origin} onClose={() => setPoster(false)} />}
    </section>
  );
}

/* ============================================================ objectives */

function Objectives({ data }: { data: Payload }) {
  const cell = useMemo(() => new Map(data.cells.map((c) => [`${c.userId}:${c.taskId}`, c])), [data.cells]);
  const text = new Map(data.objectives.map((o) => [o.code, o.text.ru]));
  const n = data.roster.length;
  if (n === 0) return <Empty text="В классе пока нет учеников." />;
  const rows = objectiveShares(data.lessons, data.roster, (u, t) => !!cell.get(`${u}:${t}`)?.passed);
  return (
    <section className="mt-5 max-w-5xl">
      <p className="text-[14px] leading-[20px] text-b-text-2">
        Цель обучения (ЦО) из КТП считается освоенной, когда ученик выполнил не меньше 80% заданий по ней (включая пробные тесты). Полоса — сколько
        заданий по цели выполнено в среднем по классу. Это результаты практики, не оценки.
      </p>
      <dl className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 text-[14px]">
        {rows.map((r) => (
          <Fragment key={r.code}>
            <dt className="font-semibold tabular-nums">{r.code}</dt>
            <dd className="text-b-text-2">
              {text.get(r.code) ?? ""} <span className="text-[12px]">· заданий: {r.tasks}</span>
            </dd>
            <dd className="flex items-center gap-2 tabular-nums">
              <Bar value={r.average} wide />
              <span className="w-36 text-[13px]">
                освоили {r.mastered}/{n} · начали {r.started}
              </span>
            </dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}

/* ================================================================== KTP */

function KtpCoverage({ rows, grade }: { rows: KtpView[]; grade: number }) {
  const covered = rows.filter((r) => r.missing.length === 0 && r.lessons.length > 0).length;
  const dates = rows.filter((r) => r.dateMatches).length;
  return (
    <section className="mt-5">
      <p className="max-w-4xl text-[14px] leading-[20px] text-b-text-2">
        Строки КТП школы на 3 четверть ({grade} класс) и что в курсе им отвечает: урок, дата, цели обучения и сколько заданий их проверяют.
        Вместо СОР и СОЧ — тренировки и пробные тесты без оценок.
      </p>
      <p className="mt-3 text-[15px] font-semibold">
        Покрыто строк: {covered}/{rows.length} · даты совпадают: {dates}/{rows.length}
      </p>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-b-border">
        <table className="w-full border-collapse text-[14px]">
          <thead>
            <tr className="text-left text-b-text-2">
              <th className="px-3 py-2 font-medium">Уроки КТП</th>
              <th className="px-3 py-2 font-medium">Дата КТП</th>
              <th className="px-3 py-2 font-medium">В КТП</th>
              <th className="px-3 py-2 font-medium">Урок в курсе</th>
              <th className="px-3 py-2 font-medium">ЦО → заданий (из них Scratch)</th>
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ktp.join("-")} className="border-t border-b-border align-top">
                <td className="px-3 py-2 tabular-nums">
                  {r.ktp[0]}–{r.ktp[1]}
                </td>
                <td className="px-3 py-2 whitespace-nowrap tabular-nums">{r.date.split("-").reverse().join(".")}</td>
                <td className="px-3 py-2 text-b-text-2">{r.label || "—"}</td>
                <td className="px-3 py-2">
                  {r.lessons.map((l) => (
                    <Link key={l.id} href={`/primary/${l.id}`} className="block text-b-blue underline">
                      {l.kind === "mock" ? "Пробный тест: " : ""}
                      {l.title}
                    </Link>
                  ))}
                  {r.lessons.length === 0 && <span className="text-b-warn">нет урока</span>}
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {r.expected.map((code) => (
                    <span key={code} className={`mr-3 inline-block whitespace-nowrap ${r.missing.includes(code) ? "text-b-warn" : ""}`}>
                      {code} → {r.evidence[code]?.tasks ?? 0}
                      {r.evidence[code]?.scratch ? ` (${r.evidence[code].scratch})` : ""}
                    </span>
                  ))}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">{r.missing.length === 0 && r.lessons.length > 0 && r.dateMatches ? "✅" : "⚠️"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
