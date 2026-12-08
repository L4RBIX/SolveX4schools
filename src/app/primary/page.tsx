import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getStoreHandle } from "@schools/store";
import { gradesFor, primaryViewer } from "@schools/primary/access";
import { lessonsFor } from "@schools/primary/content";
import type { Grade, Localized, PrimaryLesson } from "@schools/primary/content/types";
import { primaryLocale } from "@schools/primary/locale";
import { isLessonOpen, lessonStates, progressForLearner } from "@schools/primary/store";
import { LocaleSwitch } from "@/components/primary/locale-switch";

export const metadata: Metadata = { title: "Информатика · начальная школа" };
export const dynamic = "force-dynamic";

/**
 * The primary home: this grade's lessons, in KTP order, with what is done.
 *
 * A learner sees their own grade, and a lesson the teacher has closed (a СОР
 * before its day) as closed. A teacher sees every grade (`?grade=`), in
 * preview — the way to try a lesson before the class does — with the KTP
 * objective codes a child does not need.
 */

const T = {
  title: { ru: "Информатика", kk: "Информатика" },
  preview: { ru: "Предпросмотр учителя", kk: "Мұғалімнің алдын ала қарауы" },
  grade: { ru: "класс", kk: "сынып" },
  quarter: { ru: "3 четверть", kk: "3-тоқсан" },
  lessonsDone: { ru: "уроков пройдено", kk: "сабақ өтілді" },
  lessons: { ru: "Уроки", kk: "Сабақтар" },
  review: { ru: "Повторение", kk: "Қайталау" },
  sor: { ru: "СОР", kk: "БЖБ" },
  soch: { ru: "СОЧ", kk: "ТЖБ" },
  closed: { ru: "Откроет учитель", kk: "Мұғалім ашады" },
  none: { ru: "Уроков для этого класса пока нет.", kk: "Бұл сыныпқа әзірге сабақ жоқ." },
  tasks: { ru: "заданий", kk: "тапсырма" },
  start: { ru: "Начать", kk: "Бастау" },
  goOn: { ru: "Продолжить", kk: "Жалғастыру" },
} satisfies Record<string, Localized>;

const DEFAULT_ICON: Record<NonNullable<PrimaryLesson["kind"]>, string> = { lesson: "🧩", review: "🔁", sor: "📝" };

export default async function PrimaryHome({ searchParams }: { searchParams: Promise<{ grade?: string; lang?: string }> }) {
  const viewer = await primaryViewer();
  if (!viewer) redirect("/home");
  if (viewer.user?.mustChangePassword) redirect("/account/password");

  const query = await searchParams;
  const locale = await primaryLocale(query.lang);
  const L = (t: Localized) => (locale === "kk" && t.kk ? t.kk : t.ru);
  const grades = gradesFor(viewer);
  const asked = Number(query.grade);
  const grade: Grade = grades.includes(asked as Grade) ? (asked as Grade) : grades[0];
  const lessons = lessonsFor(grade, { includeDrafts: viewer.mode === "preview" });
  const young = grade <= 2;

  let done = new Map<string, { passed: boolean; tries: number }>();
  let states = new Map<string, boolean>();
  if (viewer.mode === "learner") {
    const { sql } = await getStoreHandle();
    done = await progressForLearner(sql, viewer.user.userId);
    states = await lessonStates(sql, viewer.placement.schoolId, viewer.placement.classId);
  }
  const isDone = (lesson: PrimaryLesson, taskId: string) =>
    lesson.kind === "sor" ? (done.get(taskId)?.tries ?? 0) > 0 : !!done.get(taskId)?.passed;
  const finished = lessons.filter((l) => l.tasks.every((t) => isDone(l, t.id))).length;
  const dateFmt = new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : "ru-RU", { day: "numeric", month: "long" });

  return (
    <div className="min-h-dvh bg-b-bg font-b-sans text-b-fg">
      <div className="mx-auto max-w-3xl px-5 py-10">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium text-b-text-2">
              {viewer.user ? viewer.user.displayName : L(T.preview)} · {grade} {L(T.grade)}
            </p>
            <h1 className={`mt-1 font-semibold tracking-[-0.015em] ${young ? "text-[38px] leading-[46px]" : "text-[32px] leading-[40px]"}`}>
              {L(T.title)}
            </h1>
          </div>
          <LocaleSwitch locale={locale} />
        </div>

        {grades.length > 1 && (
          <nav aria-label="Класс" className="mt-6 flex gap-2">
            {grades.map((g) => (
              <Link
                key={g}
                href={`/primary?grade=${g}`}
                aria-current={g === grade ? "page" : undefined}
                className={`flex size-11 items-center justify-center rounded-full text-[17px] font-semibold ${
                  g === grade ? "bg-b-fg text-b-bg" : "bg-b-fg/8 hover:bg-b-fg/15"
                }`}
              >
                {g}
              </Link>
            ))}
          </nav>
        )}

        {lessons.length > 0 && (
          <section className="mt-8 rounded-3xl bg-b-fg/5 px-6 py-5">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-[17px] font-semibold">{L(T.quarter)}</p>
              <p className="text-[15px] tabular-nums text-b-text-2">
                {finished}/{lessons.length} {L(T.lessonsDone)}
              </p>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-b-fg/10" role="progressbar" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={finished}>
              <div className="h-full rounded-full bg-b-green transition-[width]" style={{ width: `${(finished / lessons.length) * 100}%` }} />
            </div>
          </section>
        )}

        <ol className="mt-6 flex flex-col gap-4">
          {lessons.map((lesson) => {
            const total = lesson.tasks.length;
            const passed = lesson.tasks.filter((t) => isDone(lesson, t.id)).length;
            const complete = passed === total;
            const open = viewer.mode === "preview" || isLessonOpen(lesson, states);
            const kind = lesson.kind ?? "lesson";
            const date = dateFmt.format(new Date(`${lesson.date}T00:00:00`));
            const card = (
              <>
                <div
                  aria-hidden
                  className={[
                    "flex shrink-0 items-center justify-center rounded-2xl",
                    young ? "size-[72px] text-[40px]" : "size-14 text-[30px]",
                    complete ? "bg-b-green/15" : kind === "sor" ? "bg-b-warn-cta/20" : "bg-b-blue/12",
                  ].join(" ")}
                >
                  {complete ? "✅" : open ? (lesson.icon ?? DEFAULT_ICON[kind]) : "🔒"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {kind !== "lesson" && (
                      <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${kind === "sor" ? "bg-b-warn-cta/25" : "bg-b-fg/8"}`}>
                        {L(kind === "sor" ? (lesson.sor?.term ? T.soch : T.sor) : T.review)}
                      </span>
                    )}
                    <p className={`font-semibold ${young ? "text-[22px] leading-[28px]" : "text-[19px] leading-[26px]"}`}>{L(lesson.title)}</p>
                  </div>
                  <p className="mt-1 text-[14px] text-b-text-2">
                    {date} · {total} {L(T.tasks)}
                    {viewer.mode === "preview" && <> · КТП {lesson.ktp[0]}–{lesson.ktp[1]} · ЦО {lesson.objectives.join(", ")}</>}
                  </p>
                  {open && !complete && passed > 0 && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-b-fg/10">
                      <div className="h-full rounded-full bg-b-blue" style={{ width: `${(passed / total) * 100}%` }} />
                    </div>
                  )}
                </div>
                <p className="shrink-0 text-[15px] font-medium tabular-nums text-b-text-2">
                  {open ? (complete || passed > 0 ? `${passed}/${total}` : L(T.start)) : L(T.closed)}
                </p>
              </>
            );
            return (
              <li key={lesson.id}>
                {open ? (
                  <Link
                    href={`/primary/${lesson.id}`}
                    className="flex items-center gap-5 rounded-3xl border border-b-border bg-b-elevated p-5 transition-colors hover:border-b-fg/40"
                  >
                    {card}
                  </Link>
                ) : (
                  <div aria-disabled className="flex items-center gap-5 rounded-3xl border border-dashed border-b-border p-5 opacity-70">
                    {card}
                  </div>
                )}
              </li>
            );
          })}
          {lessons.length === 0 && <li className="text-[16px] text-b-text-2">{L(T.none)}</li>}
        </ol>
      </div>
    </div>
  );
}
