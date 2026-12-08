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
import { objectiveShares } from "@schools/primary/analytics";
import { OBJECTIVES } from "@schools/primary/content/objectives";
import { SignOutButton } from "@/components/primary/sign-in";
import { doorOf } from "@schools/primary/roster";
import { backupScopeFor } from "@schools/primary/backup-scope";

export const metadata: Metadata = { title: "Информатика · начальная школа" };
export const dynamic = "force-dynamic";

/**
 * The primary home: this grade's lessons, in KTP order, with what is done.
 *
 * A learner sees their own grade, and a lesson the teacher has closed for
 * the class as closed. A teacher sees every grade (`?grade=`), in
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
  mockSor: { ru: "Тренировка к СОР", kk: "БЖБ-ға дайындық" },
  mockSoch: { ru: "Пробный СОЧ", kk: "Сынақ ТЖБ" },
  closed: { ru: "Откроет учитель", kk: "Мұғалім ашады" },
  none: { ru: "Уроков для этого класса пока нет.", kk: "Бұл сыныпқа әзірге сабақ жоқ." },
  tasks: { ru: "заданий", kk: "тапсырма" },
  start: { ru: "Начать", kk: "Бастау" },
  goOn: { ru: "Продолжить", kk: "Жалғастыру" },
  next: { ru: "Дальше", kk: "Келесі" },
  skills: { ru: "Мои навыки", kk: "Менің дағдыларым" },
  skillsHint: { ru: "Чем больше заданий по навыку сделано, тем полнее полоска.", kk: "Дағды бойынша тапсырма көп орындалса, жолақ толады." },
} satisfies Record<string, Localized>;

const DEFAULT_ICON: Record<NonNullable<PrimaryLesson["kind"]>, string> = { lesson: "🧩", review: "🔁", mock: "🎯" };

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
  let signOutTo = "/";
  if (viewer.mode === "learner") {
    const { sql } = await getStoreHandle();
    done = await progressForLearner(sql, viewer.user.userId);
    states = await lessonStates(sql, viewer.placement.schoolId, viewer.placement.classId);
    const door = await doorOf(sql, viewer.placement.schoolId, viewer.placement.classId);
    if (door) signOutTo = `/class/${door}`;
  }
  const isDone = (taskId: string) => !!done.get(taskId)?.passed;
  const finished = lessons.filter((l) => l.tasks.every((t) => isDone(t.id))).length;
  const nextLesson =
    viewer.mode === "learner" ? lessons.find((l) => isLessonOpen(l, states) && !l.tasks.every((t) => isDone(t.id))) : undefined;
  const skills =
    viewer.mode === "learner"
      ? objectiveShares(lessons, [{ userId: viewer.user.userId }], (_u, taskId) => isDone(taskId)).map((r) => ({
          ...r,
          // The lesson that teaches it: its icon if it has one, else its number — tiles must be told apart.
          icon: lessons.find((l) => l.objectives.includes(r.code))?.icon ?? String(lessons.findIndex((l) => l.objectives.includes(r.code)) + 1),
          text: OBJECTIVES.get(r.code)?.text,
        }))
      : [];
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
          <div className="flex flex-col items-end gap-2">
            <LocaleSwitch locale={locale} />
            {viewer.mode === "learner" && <SignOutButton locale={locale} next={signOutTo} backupScope={backupScopeFor(viewer.user.userId)} />}
          </div>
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

        {nextLesson && (
          <Link
            href={`/primary/${nextLesson.id}`}
            className={`mt-6 flex items-center gap-5 rounded-3xl bg-b-blue text-b-on-fill transition-transform hover:scale-[1.01] ${young ? "p-6" : "p-5"}`}
          >
            <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-2xl bg-b-on-fill/15 ${young ? "size-24 text-[56px]" : "size-16 text-[36px]"}`}>
              {nextLesson.icon ?? DEFAULT_ICON[nextLesson.kind ?? "lesson"]}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium opacity-80">{L(T.next)}</span>
              <span className={`block font-semibold ${young ? "text-[28px] leading-[34px]" : "text-[22px] leading-[28px]"}`}>{L(nextLesson.title)}</span>
            </span>
            <span aria-hidden className={young ? "text-[56px]" : "text-[36px]"}>
              ▶
            </span>
          </Link>
        )}

        {skills.length > 0 && (
          <section className="mt-6 rounded-3xl bg-b-fg/5 px-6 py-5" aria-label={L(T.skills)}>
            <p className="text-[17px] font-semibold">{L(T.skills)}</p>
            {young ? (
              <ul className="mt-3 flex flex-wrap gap-3">
                {skills.map((k) => {
                  const stars = k.average >= 0.8 ? 3 : k.average >= 0.5 ? 2 : k.average > 0 ? 1 : 0;
                  return (
                    <li key={k.code} title={k.text ? L(k.text) : k.code} className="flex flex-col items-center gap-1 rounded-2xl bg-b-elevated px-3 py-2">
                      <span aria-hidden className={`leading-none ${/^\d+$/.test(k.icon) ? "flex size-10 items-center justify-center rounded-full bg-b-blue/15 text-[22px] font-bold text-b-blue" : "text-[36px]"}`}>
                        {k.icon}
                      </span>
                      <span className="text-[18px] leading-none tracking-[2px]" aria-label={`${stars}/3`}>
                        {"★".repeat(stars)}
                        <span className="text-b-text-off">{"★".repeat(3 - stars)}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <>
                <p className="mt-1 text-[13px] text-b-text-2">{L(T.skillsHint)}</p>
                <ul className="mt-3 flex flex-col gap-2.5">
                  {skills.map((k) => (
                    <li key={k.code} className="grid grid-cols-[1fr_120px] items-center gap-3">
                      <span className="text-[14px] leading-[18px]">{k.text ? L(k.text) : k.code}</span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-b-fg/10" role="img" aria-label={`${Math.round(k.average * 100)}%`}>
                        <span
                          className={`block h-full rounded-full ${k.average >= 0.8 ? "bg-b-green" : "bg-b-blue"}`}
                          style={{ width: `${Math.round(k.average * 100)}%` }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        <ol className="mt-6 flex flex-col gap-4">
          {lessons.map((lesson) => {
            const total = lesson.tasks.length;
            const passed = lesson.tasks.filter((t) => isDone(t.id)).length;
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
                    complete ? "bg-b-green/15" : kind === "mock" ? "bg-b-purple/12" : "bg-b-blue/12",
                  ].join(" ")}
                >
                  {complete ? "✅" : open ? (lesson.icon ?? DEFAULT_ICON[kind]) : "🔒"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {kind !== "lesson" && (
                      <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${kind === "mock" ? "bg-b-purple/15 text-b-purple" : "bg-b-fg/8"}`}>
                        {L(kind === "mock" ? (lesson.prep?.for === "soch" ? T.mockSoch : T.mockSor) : T.review)}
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
