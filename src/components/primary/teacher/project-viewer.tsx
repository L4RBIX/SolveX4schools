"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ScratchFrame } from "../scratch-frame";

/**
 * A learner's Scratch project, opened for their teacher. The editor runs it
 * (green flag works, blocks can be inspected), and nothing is ever saved: this
 * page has no save path at all, so the child's slot cannot be touched.
 */
export function ProjectViewer({
  classId,
  learnerId,
  taskId,
  learnerName,
  taskTitle,
  lessonTitle,
}: {
  classId: string;
  learnerId: string;
  taskId: string;
  learnerName: string;
  taskTitle: string;
  lessonTitle: string;
}) {
  const [info, setInfo] = useState<string>("Загрузка проекта…");

  const initialProject = useCallback(async () => {
    const res = await fetch(`/api/primary/class/${encodeURIComponent(classId)}/learners/${learnerId}/project/${encodeURIComponent(taskId)}`, {
      cache: "no-store",
    });
    if (res.status === 204) {
      setInfo("Ученик ещё не сохранял проект по этому заданию.");
      throw new Error("no project");
    }
    if (!res.ok) {
      setInfo("Не удалось открыть проект.");
      throw new Error(String(res.status));
    }
    const at = res.headers.get("x-project-at");
    const source = res.headers.get("x-project-source") === "submitted" ? "последняя проверка" : "автосохранение";
    setInfo(`${source}${at ? `, ${new Date(at).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}` : ""} · изменения не сохраняются`);
    return await res.arrayBuffer();
  }, [classId, learnerId, taskId]);

  return (
    <div className="flex h-dvh flex-col bg-b-bg font-b-sans text-b-fg">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-b-border px-4 py-2">
        <Link
          href={`/teacher/primary?class=${encodeURIComponent(classId)}&learner=${learnerId}`}
          className="inline-flex h-9 items-center rounded-full bg-b-fg/8 px-4 text-[14px] font-semibold hover:bg-b-fg/15"
        >
          ← К ученику
        </Link>
        <p className="text-[15px] font-semibold">
          {learnerName} · {taskTitle}
        </p>
        <p className="text-[13px] text-b-text-2">
          {lessonTitle} · {info}
        </p>
      </header>
      <ScratchFrame locale="ru" initialProject={initialProject} className="min-h-0 flex-1" />
    </div>
  );
}
