import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { MESSAGES, type Messages } from "./index";
import { DEFAULT_LOCALE, LANG_COOKIE, fromAcceptLanguage, isLive, isLocale, type Locale } from "./locales";

/**
 * The visitor's language: the letters they chose (a cookie), else the browser's language if we have it,
 * else English; only a language that is open (LIVE_LOCALES). Once per request.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const chosen = (await cookies()).get(LANG_COOKIE)?.value;
  const wanted = isLocale(chosen) ? chosen : (fromAcceptLanguage((await headers()).get("accept-language")) ?? DEFAULT_LOCALE);
  // a language not open yet is read in English
  return isLive(wanted) ? wanted : DEFAULT_LOCALE;
});

export async function getMessages(): Promise<{ locale: Locale; t: Messages }> {
  const locale = await getLocale();
  return { locale, t: MESSAGES[locale] };
}
