import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getStoreHandle } from "@schools/store";
import { canOpenNow, primaryViewer } from "@schools/primary/access";
import { findLesson } from "@schools/primary/content";
import { toPublicLesson } from "@schools/primary/content/public";
import { primaryLocale } from "@schools/primary/locale";
import { progressForLearner } from "@schools/primary/store";
import { LessonPlayer } from "@/components/primary/lesson-player";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lessonId: string }> }): Promise<Metadata> {
  const lesson = findLesson((await params).lessonId);
  return { title: lesson ? lesson.title.ru : "Урок" };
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
  if (viewer.mode === "learner") {
    const { sql } = await getStoreHandle();
    const progress = await progressForLearner(sql, viewer.user.userId);
    /* In a СОР an answered question is done, right or wrong: it cannot be answered again. */
    const done = (id: string, kind: string) =>
      lesson.kind === "sor" && kind !== "scratch" ? (progress.get(id)?.tries ?? 0) > 0 : !!progress.get(id)?.passed;
    passed = lesson.tasks.filter((t) => done(t.id, t.kind)).map((t) => t.id);
  }

  return (
    <LessonPlayer
      lesson={toPublicLesson(lesson)}
      passed={passed}
      mode={viewer.mode}
      initialLocale={await primaryLocale((await searchParams).lang)}
      backHref={viewer.mode === "preview" ? `/primary?grade=${lesson.grade}` : "/primary"}
    />
  );
}
