"use client";

import { useRouter } from "next/navigation";

/**
 * РУС / ҚАЗ for the primary pages. The choice is a cookie, so the lesson list,
 * the lesson and the editor all open in the language the child picked last.
 */
export const LOCALE_COOKIE = "primary_lang";

export function LocaleSwitch({ locale }: { locale: "ru" | "kk" }) {
  const router = useRouter();
  const set = (l: "ru" | "kk") => {
    rememberLocale(l);
    router.refresh();
  };
  return (
    <div className="flex overflow-hidden rounded-full border border-b-border text-[14px] font-semibold">
      {(["ru", "kk"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={locale === l}
          className={`px-4 py-2 ${locale === l ? "bg-b-fg text-b-bg" : "text-b-text-2"}`}
        >
          {l === "ru" ? "РУС" : "ҚАЗ"}
        </button>
      ))}
    </div>
  );
}

/** For the player's own switch: remember the choice without a reload. */
export function rememberLocale(l: "ru" | "kk") {
  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}
