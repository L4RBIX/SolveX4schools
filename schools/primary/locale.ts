import "server-only";
import { cookies } from "next/headers";

/** The language a child picked last (cookie `primary_lang`), or `?lang=` when given. */
export async function primaryLocale(asked?: string): Promise<"ru" | "kk"> {
  if (asked === "kk" || asked === "ru") return asked;
  return (await cookies()).get("primary_lang")?.value === "kk" ? "kk" : "ru";
}
