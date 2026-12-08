import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@schools/auth/session";
import { findTask } from "@schools/primary/content";
import { primaryLearnerAccess } from "@schools/primary/teacher-access";
import { ProjectViewer } from "@/components/primary/teacher/project-viewer";

export const metadata: Metadata = { title: "Проект ученика" };
export const dynamic = "force-dynamic";

export default async function LearnerProjectPage({ searchParams }: { searchParams: Promise<{ class?: string; learner?: string; task?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role === "student") redirect("/primary");
  const q = await searchParams;
  if (!q.class || !q.learner || !q.task) notFound();
  const access = await primaryLearnerAccess(q.class, q.learner);
  if (access instanceof Response) notFound();
  const found = findTask(q.task);
  if (!found || found.task.kind !== "scratch" || found.lesson.grade !== access.grade) notFound();
  const name = await access.sql.query<{ display_name: string }>(`select display_name from school_accounts where user_id = $1`, [q.learner]);
  return (
    <ProjectViewer
      classId={q.class}
      learnerId={q.learner}
      taskId={q.task}
      learnerName={name.rows[0]?.display_name ?? ""}
      taskTitle={found.task.title.ru}
      lessonTitle={found.lesson.title.ru}
    />
  );
}
