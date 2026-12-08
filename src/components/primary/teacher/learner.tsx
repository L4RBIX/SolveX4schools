"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Localized } from "@schools/primary/content/types";

/**
 * One learner, for their teacher: every attempt (when, which task, what the
 * child was told), and their Scratch project for each task, opened read-only.
 */

interface Attempt {
  attemptId: string;
  at: string;
  taskId: string;
  lessonId: string;
  objective: string;
  kind: string;
  passed: boolean;
  feedback: { ru: string; kk?: string } | null;
  checks: { passed: number; total: number } | null;
  hasProject: boolean;
}

interface LessonLite {
  id: string;
  title: Localized;
  date: string;
  tasks: { id: string; kind: string; title: Localized }[];
}

export function LearnerPanel({
  classId,
  learner,
  lessons,
  onClose,
}: {
  classId: string;
  learner: { userId: string; displayName: string };
  lessons: LessonLite[];
  onClose: () => void;
}) {
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/primary/class/${encodeURIComponent(classId)}/learners/${learner.userId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { attempts: Attempt[] }) => live && setAttempts(d.attempts))
      .catch(() => live && setFailed(true));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      live = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [classId, learner.userId, onClose]);

  const task = useMemo(() => {
    const m = new Map<string, { lesson: LessonLite; title: string; kind: string }>();
    for (const l of lessons) for (const t of l.tasks) m.set(t.id, { lesson: l, title: t.title.ru, kind: t.kind });
    return m;
  }, [lessons]);

  const projects = useMemo(() => {
    const seen = new Set<string>();
    return (attempts ?? []).filter((a) => a.hasProject && !seen.has(a.taskId) && seen.add(a.taskId));
  }, [attempts]);

  const byDay = useMemo(() => {
    const days = new Map<string, Attempt[]>();
    for (const a of attempts ?? []) {
      const d = new Date(a.at).toLocaleDateString("ru-RU", { day: "numeric", month: "long", weekday: "short" });
      days.set(d, [...(days.get(d) ?? []), a]);
    }
    return [...days];
  }, [attempts]);

  const projectHref = (taskId: string) =>
    `/teacher/primary/project?class=${encodeURIComponent(classId)}&learner=${learner.userId}&task=${encodeURIComponent(taskId)}`;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal
        aria-label={learner.displayName}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[560px] flex-col overflow-hidden bg-b-bg shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-b-border px-5 py-3">
          <h2 className="flex-1 text-[19px] font-semibold">{learner.displayName}</h2>
          <button type="button" onClick={onClose} className="h-9 rounded-full bg-b-fg/8 px-4 text-[14px] font-semibold hover:bg-b-fg/15">
            Закрыть
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {failed && <p className="text-[14px] text-b-warn">Не удалось загрузить историю.</p>}
          {!attempts && !failed && <p className="text-[14px] text-b-text-2">Загрузка…</p>}
          {attempts && attempts.length === 0 && <p className="text-[14px] text-b-text-2">Пока ни одной попытки.</p>}

          {projects.length > 0 && (
            <section>
              <h3 className="text-[15px] font-semibold">Проекты Scratch</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {projects.map((a) => (
                  <li key={a.taskId}>
                    <Link
                      href={projectHref(a.taskId)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-b-border px-3 py-1.5 text-[13px] font-medium hover:border-b-blue"
                    >
                      {a.passed ? "✅" : "🛠"} {task.get(a.taskId)?.title ?? a.taskId}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {byDay.map(([day, list]) => (
            <section key={day} className="mt-5">
              <h3 className="text-[13px] font-semibold text-b-text-2 uppercase">{day}</h3>
              <ol className="mt-2 flex flex-col gap-1.5">
                {list.map((a) => {
                  const t = task.get(a.taskId);
                  return (
                    <li key={a.attemptId} className="rounded-xl border border-b-border px-3 py-2">
                      <div className="flex items-baseline gap-2">
                        <span className="w-11 shrink-0 text-[12px] text-b-text-2 tabular-nums">
                          {new Date(a.at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span aria-label={a.passed ? "выполнено" : "не получилось"}>{a.passed ? "✅" : "❌"}</span>
                        <span className="min-w-0 flex-1 text-[14px] font-medium">{t?.title ?? a.taskId}</span>
                        {a.hasProject && (
                          <Link href={projectHref(a.taskId)} className="shrink-0 text-[12px] text-b-blue underline">
                            проект
                          </Link>
                        )}
                      </div>
                      <p className="mt-0.5 pl-[3.25rem] text-[12px] text-b-text-2">
                        {t?.lesson.title.ru} · ЦО {a.objective}
                        {a.checks ? ` · проверок пройдено ${a.checks.passed}/${a.checks.total}` : ""}
                      </p>
                      {!a.passed && a.feedback?.ru && <p className="mt-1 pl-[3.25rem] text-[13px]">Подсказка ребёнку: «{a.feedback.ru}»</p>}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}
