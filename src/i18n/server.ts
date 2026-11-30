import { cookies } from "next/headers";
import { LOCALE_COOKIE } from "@/lib/preferences";
import { dictionaries, type Locale } from "./dictionaries";

export async function getI18n() {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: Locale = value === "en" ? "en" : "ar";
  return { locale, dir: locale === "ar" ? "rtl" : "ltr", t: dictionaries[locale] } as const;
}
