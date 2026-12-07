import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@schools/auth/session";
import { getStore } from "@schools/store";
import { TeacherShell } from "@/components/teacher/shell";
import { TeacherPrimary } from "@/components/primary/teacher-primary";

export const metadata: Metadata = { title: "Scratch · начальная школа" };
export const dynamic = "force-dynamic";

export default async function TeacherPrimaryPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role === "student") redirect("/home");
  if (user.mustChangePassword) redirect("/account/password");

  const store = await getStore();
  const classes = await store.classesForTeacher(user.userId);

  return (
    <TeacherShell classes={classes.map((c) => ({ classId: c.classId, className: c.name }))}>
      <TeacherPrimary />
    </TeacherShell>
  );
}
