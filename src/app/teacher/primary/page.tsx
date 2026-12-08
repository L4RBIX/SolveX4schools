import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@schools/auth/session";
import { getStoreHandle } from "@schools/store";
import { hasOtherClasses, primaryClassesFor } from "@schools/primary/teacher";
import { PrimaryRoom } from "@/components/primary/teacher/room";
import { ktpView } from "@schools/primary/content/coverage";
import { config } from "@schools/config";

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
  const ktp = ktpView();
  return <PrimaryRoom classes={classes} isAdmin={user.role === "admin"} hasOther={hasOther} ktp={ktp} schoolName={config.pilot.schoolName} />;
}
