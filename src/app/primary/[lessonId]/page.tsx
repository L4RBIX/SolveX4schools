import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getStoreHandle } from "@schools/store";
import { canOpen, primaryViewer } from "@schools/primary/access";
import { findLesson } from "@schools/primary/content";
import { toPublicLesson } from "@schools/primary/content/public";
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
  if (!lesson || !canOpen(viewer, lesson)) notFound();

  let passed: string[] = [];
  if (viewer.mode === "learner") {
    const { sql } = await getStoreHandle();
    const progress = await progressForLearner(sql, viewer.user.userId);
    passed = lesson.tasks.filter((t) => progress.get(t.id)?.passed).map((t) => t.id);
  }

  return (
    <LessonPlayer
      lesson={toPublicLesson(lesson)}
      passed={passed}
      mode={viewer.mode}
      initialLocale={(await searchParams).lang === "kk" ? "kk" : "ru"}
      backHref={viewer.mode === "preview" ? `/primary?grade=${lesson.grade}` : "/primary"}
    />
  );
}
