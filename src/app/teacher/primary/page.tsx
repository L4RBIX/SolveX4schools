import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@schools/auth/session";
import { getStoreHandle } from "@schools/store";
import { hasOtherClasses, primaryClassesFor } from "@schools/primary/teacher";
import { PrimaryRoom, type KtpView } from "@/components/primary/teacher/room";
import { coverage } from "@schools/primary/content/coverage";

export const metadata: Metadata = { title: "Scratch · начальная школа" };
export const dynamic = "force-dynamic";

export default async function TeacherPrimaryPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role === "student") redirect("/primary");
  if (user.mustChangePassword) redirect("/account/password");

  const { sql } = await getStoreHandle();
  const classes = await primaryClassesFor(sql, user);
  const hasOther = await hasOtherClasses(sql, user);
  /* The KTP rows of the term and what in the course answers each — for the
     teacher and the principal to check the course against the school's plan. */
  const ktp: KtpView[] = coverage().map((c) => ({
    grade: c.row.grade,
    ktp: c.row.ktp,
    date: c.row.date,
    label: c.row.label,
    expected: c.expected,
    lessons: c.lessons.map((l) => ({ id: l.id, title: l.title.ru, date: l.date, kind: l.kind ?? "lesson" })),
    evidence: Object.fromEntries(c.evidence),
    missing: c.missing,
    dateMatches: c.dateMatches,
  }));
  return <PrimaryRoom classes={classes} isAdmin={user.role === "admin"} hasOther={hasOther} ktp={ktp} />;
}
