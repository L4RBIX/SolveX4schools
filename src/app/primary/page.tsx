import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getStoreHandle } from "@schools/store";
import { gradesFor, primaryViewer } from "@schools/primary/access";
import { lessonsFor } from "@schools/primary/content";
import type { Grade } from "@schools/primary/content/types";
import { progressForLearner } from "@schools/primary/store";

export const metadata: Metadata = { title: "Информатика · начальная школа" };
export const dynamic = "force-dynamic";

/**
 * The primary home: this grade's lessons, in KTP order, with what is done.
 *
 * A learner sees their own grade. A teacher sees every grade (`?grade=`), in
 * preview — the way to try a lesson before the class does.
 */
export default async function PrimaryHome({ searchParams }: { searchParams: Promise<{ grade?: string }> }) {
  const viewer = await primaryViewer();
  if (!viewer) redirect("/home");
  if (viewer.user?.mustChangePassword) redirect("/account/password");

  const grades = gradesFor(viewer);
  const asked = Number((await searchParams).grade);
  const grade: Grade = grades.includes(asked as Grade) ? (asked as Grade) : grades[0];
  const lessons = lessonsFor(grade, { includeDrafts: viewer.mode === "preview" });

  let done = new Map<string, { passed: boolean }>();
  if (viewer.mode === "learner") {
    const { sql } = await getStoreHandle();
    done = await progressForLearner(sql, viewer.user.userId);
  }

  return (
    <div className="min-h-dvh bg-b-bg font-b-sans text-b-fg">
      <div className="mx-auto max-w-3xl px-5 py-10">
        <p className="text-[15px] font-medium text-b-text-2">
          {viewer.user ? viewer.user.displayName : "Предпросмотр"} · {grade} класс
        </p>
        <h1 className="mt-1 text-[32px] leading-[40px] font-semibold tracking-[-0.015em]">Информатика</h1>

        {grades.length > 1 && (
          <nav aria-label="Класс" className="mt-6 flex gap-2">
            {grades.map((g) => (
              <Link
                key={g}
                href={`/primary?grade=${g}`}
                aria-current={g === grade ? "page" : undefined}
                className={`flex size-11 items-center justify-center rounded-full text-[17px] font-semibold ${
                  g === grade ? "bg-b-fg text-b-bg" : "bg-b-fg/8"
                }`}
              >
                {g}
              </Link>
            ))}
          </nav>
        )}

        <ol className="mt-8 flex flex-col gap-4">
          {lessons.map((lesson) => {
            const total = lesson.tasks.length;
            const passed = lesson.tasks.filter((t) => done.get(t.id)?.passed).length;
            const date = new Date(`${lesson.date}T00:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
            return (
              <li key={lesson.id}>
                <Link
                  href={`/primary/${lesson.id}`}
                  className="flex items-center gap-5 rounded-3xl border border-b-border bg-b-elevated p-5 transition-colors hover:border-b-fg/40"
                >
                  <div
                    className={`flex size-14 shrink-0 items-center justify-center rounded-2xl text-[20px] font-semibold ${
                      passed === total ? "bg-b-green text-b-on-fill" : "bg-b-blue text-b-on-fill"
                    }`}
                  >
                    {passed === total ? "✓" : lesson.ktp[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[19px] leading-[26px] font-semibold">{lesson.title.ru}</p>
                    <p className="mt-1 text-[14px] text-b-text-2">
                      Уроки {lesson.ktp[0]}–{lesson.ktp[1]} · {date} · ЦО {lesson.objectives.join(", ")}
                    </p>
                  </div>
                  <p className="shrink-0 text-[15px] font-medium tabular-nums text-b-text-2">
                    {passed}/{total}
                  </p>
                </Link>
              </li>
            );
          })}
          {lessons.length === 0 && <li className="text-[16px] text-b-text-2">Уроков для этого класса пока нет.</li>}
        </ol>
      </div>
    </div>
  );
}
