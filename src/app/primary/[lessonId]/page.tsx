import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getStoreHandle } from "@schools/store";
import { canOpenNow, primaryViewer } from "@schools/primary/access";
import { findLesson, lessonsFor } from "@schools/primary/content";
import { OBJECTIVES } from "@schools/primary/content/objectives";
import type { Localized } from "@schools/primary/content/types";
import { toPublicLesson } from "@schools/primary/content/public";
import { primaryLocale } from "@schools/primary/locale";
import { progressForLearner } from "@schools/primary/store";
import { LessonPlayer } from "@/components/primary/lesson-player";
import { backupScopeFor } from "@schools/primary/backup-scope";
import { config } from "@schools/config";
import { createProvider } from "@schools/primary/ai/provider";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const lesson = findLesson((await params).lessonId);
  const locale = await primaryLocale((await searchParams).lang);
  if (!lesson) return { title: locale === "kk" ? "Сабақ" : "Урок" };
  return { title: (locale === "kk" && lesson.title.kk) || lesson.title.ru };
}

export default async function PrimaryLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const viewer = await primaryViewer();
  if (!viewer) redirect("/home");
  if (viewer.user?.mustChangePassword) redirect("/account/password");

  const lesson = findLesson((await params).lessonId);
  if (!lesson || !(await canOpenNow(viewer, lesson))) notFound();

  let passed: string[] = [];
  const tries: Record<string, number> = {};
  if (viewer.mode === "learner") {
    const { sql } = await getStoreHandle();
    const progress = await progressForLearner(sql, viewer.user.userId);
    passed = lesson.tasks.filter((t) => progress.get(t.id)?.passed).map((t) => t.id);
    for (const t of lesson.tasks) tries[t.id] = progress.get(t.id)?.tries ?? 0;
  }

  /* A mock test's review links each objective to the lesson that taught it. */
  const revisit: Record<string, { id: string; title: Localized }> = {};
  const objectiveNames: Record<string, Localized> = {};
  for (const code of lesson.objectives) {
    const text = OBJECTIVES.get(code)?.text;
    if (text) objectiveNames[code] = text;
    if (lesson.kind !== "mock") continue;
    const taught = lessonsFor(lesson.grade).find((l) => (l.kind ?? "lesson") === "lesson" && l.objectives.includes(code));
    if (taught) revisit[code] = { id: taught.id, title: taught.title };
  }

  return (
    <LessonPlayer
      lesson={toPublicLesson(lesson)}
      passed={passed}
      tries={tries}
      revisit={revisit}
      objectiveNames={objectiveNames}
      mode={viewer.mode}
      initialLocale={await primaryLocale((await searchParams).lang)}
      backHref={viewer.mode === "preview" ? `/primary?grade=${lesson.grade}` : "/primary"}
      backupScope={viewer.mode === "learner" ? backupScopeFor(viewer.user.userId) : null}
      aiHelp={createProvider(config.primaryAi) !== null}
    />
  );
}
