/**
 * The languages of the site, chosen by letters at the top (no flags: a language is not a country).
 * English is the source; every other language falls back to it. Arabic reads right to left.
 */
export const LOCALES = ["en", "de", "es", "fr", "nl", "pl", "ar", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
/**
 * The languages that are open: all of them. A language closed here keeps its letters at the top,
 * but cannot be chosen, and its visitors read English (tests/i18n checks every open one is complete).
 */
export const LIVE_LOCALES: readonly Locale[] = LOCALES;
export function isLive(locale: Locale): boolean {
  return LIVE_LOCALES.includes(locale);
}

/** what the letters say */
export const LETTERS: Record<Locale, string> = { en: "EN", de: "DE", es: "ES", fr: "FR", nl: "NL", pl: "PL", ar: "AR", ru: "RU" };
/** each language named in itself, for screen readers and the tooltip */
export const LANGUAGE_NAME: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  nl: "Nederlands",
  pl: "Polski",
  ar: "العربية",
  ru: "Русский",
};
/** the tag for <html lang> */
export const LANG_TAG: Record<Locale, string> = { en: "en", de: "de", es: "es", fr: "fr", nl: "nl", pl: "pl", ar: "ar", ru: "ru" };
/** the tag for dates and numbers: Arabic with the digits of the records and the prices (0–9) */
export const FORMAT_TAG: Record<Locale, string> = { ...LANG_TAG, ar: "ar-u-nu-latn" };
/** which way the language reads */
export const DIR: Record<Locale, "ltr" | "rtl"> = { en: "ltr", de: "ltr", es: "ltr", fr: "ltr", nl: "ltr", pl: "ltr", ar: "rtl", ru: "ltr" };
/** the order of the plural forms in a message ("{n} place|{n} places"), as Intl.PluralRules names them */
export const PLURAL_FORMS: Record<Locale, Intl.LDMLPluralRule[]> = {
  en: ["one", "other"],
  de: ["one", "other"],
  es: ["one", "other"],
  fr: ["one", "other"],
  nl: ["one", "other"],
  pl: ["one", "few", "many", "other"],
  ar: ["zero", "one", "two", "few", "many", "other"],
  ru: ["one", "few", "many", "other"],
};

export const LANG_COOKIE = "lang";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** the best of our languages for an Accept-Language header, or null */
export function fromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const wanted = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { base: tag.split("-")[0], q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter((w) => w.base && w.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const w of wanted) if (isLocale(w.base)) return w.base;
  return null;
}

export type Translated = Record<Locale, string>;
