import type { Metadata } from "next";
import { primaryLocale } from "@schools/primary/locale";
import { CardSignIn } from "@/components/primary/sign-in";

export const metadata: Metadata = { title: "Вход по карточке", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Where a learner's QR card leads: /card#<token>. The token is read from the
 * fragment in the browser (see CardSignIn), never from the query string.
 */
export default async function CardPage() {
  const locale = await primaryLocale();
  return (
    <div className="min-h-dvh bg-b-bg font-b-sans text-b-fg">
      <CardSignIn locale={locale} />
    </div>
  );
}
