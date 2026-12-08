import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStoreHandle } from "@schools/store";
import { primaryLocale } from "@schools/primary/locale";
import { doorView } from "@schools/primary/roster";
import { DoorSignIn } from "@/components/primary/sign-in";
import { LocaleSwitch } from "@/components/primary/locale-switch";

export const metadata: Metadata = { title: "Вход в класс", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * The class door: the link a teacher puts on the board. First names of the
 * class's learners who have a card; a tap and three pictures sign one in.
 * A closed or changed door is a plain 404.
 */
export default async function ClassDoorPage({ params, searchParams }: { params: Promise<{ door: string }>; searchParams: Promise<{ lang?: string }> }) {
  const { door } = await params;
  const locale = await primaryLocale((await searchParams).lang);
  const { sql } = await getStoreHandle();
  const view = await doorView(sql, door);
  if (!view) notFound();
  return (
    <div className="relative min-h-dvh bg-b-bg font-b-sans text-b-fg">
      <div className="absolute top-5 right-4">
        <LocaleSwitch locale={locale} />
      </div>
      <DoorSignIn door={door} className={view.className} learners={view.learners} locale={locale} />
    </div>
  );
}
