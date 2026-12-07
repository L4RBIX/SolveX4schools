"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { useTeacherView } from "@/components/teacher/shell";
import type { Localized } from "@schools/primary/content/types";

/**
 * The teacher's view of a primary class: per KTP lesson and task, who has done
 * it and in how many tries, with the objective (ЦО) each task is evidence for.
 *
 * Read from `/api/primary/class/{classId}`. A class that is not yet marked as
 * a primary class gets the grade picker instead — the one setting this view
 * needs, and the teacher knows it better than any provisioning script.
 */

interface Payload {
  grade: number | null;
  lessons?: {
    id: string;
    ktp: [number, number];
    date: string;
    title: Localized;
    objectives: string[];
    tasks: { id: string; kind: string; objective: string; title: Localized }[];
  }[];
  objectives?: { code: string; text: Localized }[];
  roster?: { userId: string; displayName: string }[];
  cells?: { userId: string; taskId: string; tries: number; passed: boolean; triesToPass: number | null }[];
}

async function fetchClass(classId: string): Promise<Payload | null> {
  const res = await fetch(`/api/primary/class/${encodeURIComponent(classId)}`, { cache: "no-store" }).catch(() => null);
  return res?.ok ? ((await res.json()) as Payload) : null;
}

const KIND: Record<string, string> = { scratch: "Scratch", choice: "Вопрос", order: "Порядок" };

export function TeacherPrimary() {
  const { classId, className } = useTeacherView();
  /* Keyed by class, so switching class shows "loading" without resetting state in the effect. */
  const [loaded, setLoaded] = useState<{ classId: string; data: Payload | null } | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    void fetchClass(classId).then((data) => {
      if (live) setLoaded({ classId, data });
    });
    return () => {
      live = false;
    };
  }, [classId, version]);

  const current = loaded?.classId === classId ? loaded : null;
  const data = current?.data;
  const error = !!current && !current.data;

  const setGrade = async (grade: number) => {
    await fetch(`/api/primary/class/${encodeURIComponent(classId)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ grade }),
    });
    setVersion((v) => v + 1);
  };

  if (error) return <p className="py-10 text-[15px]">Не удалось загрузить данные класса. Обновите страницу.</p>;
  if (!current || !data) return <p className="py-10 text-[15px] text-b-text-2">Загрузка…</p>;

  if (!data.grade) {
    return (
      <section className="max-w-xl py-8">
        <h2 className="text-[17px] font-semibold">{className} — начальная школа?</h2>
        <p className="mt-2 text-[14px] leading-[20px] text-b-text-2">
          Выберите класс, и ученики увидят уроки Scratch по вашему КТП. Для 9-го класса ничего выбирать не нужно.
        </p>
        <div className="mt-4 flex gap-2">
          {[1, 2, 3, 4, 5].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => void setGrade(g)}
              className="flex size-11 items-center justify-center rounded-full bg-b-fg/8 text-[17px] font-semibold hover:bg-b-fg/15"
            >
              {g}
            </button>
          ))}
        </div>
      </section>
    );
  }

  const roster = data.roster ?? [];
  const lessons = data.lessons ?? [];
  const cell = new Map((data.cells ?? []).map((c) => [`${c.userId}:${c.taskId}`, c]));
  const objectiveText = new Map((data.objectives ?? []).map((o) => [o.code, o.text.ru]));

  return (
    <section className="py-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="text-[17px] font-semibold">
          {className} · {data.grade} класс · Scratch и алгоритмы
        </h2>
        <Link href={`/primary?grade=${data.grade}`} className="text-[14px] text-b-blue underline">
          Открыть уроки как ученик
        </Link>
      </div>

      {lessons.map((lesson) => {
        const tasks = lesson.tasks;
        const doneBy = (taskId: string) => roster.filter((r) => cell.get(`${r.userId}:${taskId}`)?.passed).length;
        return (
          <div key={lesson.id} className="mt-6 overflow-x-auto rounded-2xl border border-b-border">
            <div className="border-b border-b-border px-4 py-3">
              <p className="text-[15px] font-semibold">
                Уроки {lesson.ktp[0]}–{lesson.ktp[1]} · {lesson.title.ru}
              </p>
              <ul className="mt-1 text-[13px] leading-[18px] text-b-text-2">
                {lesson.objectives.map((code) => (
                  <li key={code}>
                    <span className="font-semibold tabular-nums">{code}</span> {objectiveText.get(code)}
                  </li>
                ))}
              </ul>
            </div>
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="text-left align-bottom">
                  <th className="sticky left-0 bg-b-bg px-4 py-2 font-medium text-b-text-2">Ученик</th>
                  {tasks.map((t, i) => (
                    <th key={t.id} className="min-w-[92px] px-2 py-2 text-center font-medium">
                      <span className="block text-[13px]">
                        {i + 1}. {t.title.ru}
                      </span>
                      <span className="block text-[12px] font-normal text-b-text-2 tabular-nums">
                        {KIND[t.kind]} · {t.objective}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roster.map((r) => (
                  <tr key={r.userId} className="border-t border-b-border">
                    <td className="sticky left-0 bg-b-bg px-4 py-2 whitespace-nowrap">{r.displayName}</td>
                    {tasks.map((t) => {
                      const c = cell.get(`${r.userId}:${t.id}`);
                      return (
                        <td key={t.id} className="px-2 py-2 text-center tabular-nums">
                          {!c ? (
                            <span className="text-b-text-off">—</span>
                          ) : c.passed ? (
                            <span
                              className="inline-flex min-w-[52px] justify-center rounded-full bg-b-green/15 px-2 py-0.5 font-medium text-b-green"
                              title={`Выполнено с ${c.triesToPass}-й попытки`}
                            >
                              ✓ {c.triesToPass}
                            </span>
                          ) : (
                            <span
                              className="inline-flex min-w-[52px] justify-center rounded-full bg-b-warn-cta/15 px-2 py-0.5"
                              title={`${c.tries} попыток, пока не выполнено`}
                            >
                              {c.tries} ×
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="border-t border-b-border text-b-text-2">
                  <td className="sticky left-0 bg-b-bg px-4 py-2">Выполнили</td>
                  {tasks.map((t) => (
                    <td key={t.id} className="px-2 py-2 text-center tabular-nums">
                      {doneBy(t.id)}/{roster.length}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        );
      })}
      {roster.length === 0 && <p className="mt-4 text-[14px] text-b-text-2">В классе пока нет учеников.</p>}
      <p className="mt-4 text-[13px] leading-[18px] text-b-text-2">
        ✓ 2 — выполнено со 2-й попытки · 3 × — три попытки, пока не выполнено · — не начинал.
      </p>
      <ObjectiveSummary lessons={lessons} roster={roster} cell={cell} objectiveText={objectiveText} />
    </section>
  );
}

/** Per ЦО: how many children have passed every task that is evidence for it. */
function ObjectiveSummary({
  lessons,
  roster,
  cell,
  objectiveText,
}: {
  lessons: NonNullable<Payload["lessons"]>;
  roster: NonNullable<Payload["roster"]>;
  cell: Map<string, { passed: boolean }>;
  objectiveText: Map<string, string>;
}) {
  const byObjective = new Map<string, string[]>();
  for (const l of lessons) for (const t of l.tasks) byObjective.set(t.objective, [...(byObjective.get(t.objective) ?? []), t.id]);
  if (byObjective.size === 0 || roster.length === 0) return null;
  return (
    <div className="mt-8 max-w-3xl">
      <h3 className="text-[15px] font-semibold">По целям обучения (ЦО)</h3>
      <dl className="mt-3 grid grid-cols-[auto_1fr_auto] gap-x-4 gap-y-2 text-[14px]">
        {[...byObjective].map(([code, taskIds]) => {
          const met = roster.filter((r) => taskIds.every((id) => cell.get(`${r.userId}:${id}`)?.passed)).length;
          return (
            <Fragment key={code}>
              <dt className="font-semibold tabular-nums">{code}</dt>
              <dd className="text-b-text-2">{objectiveText.get(code)}</dd>
              <dd className="text-right tabular-nums">
                {met}/{roster.length}
              </dd>
            </Fragment>
          );
        })}
      </dl>
      <p className="mt-2 text-[13px] text-b-text-2">Цель считается достигнутой, когда выполнены все задания урока по ней.</p>
    </div>
  );
}
