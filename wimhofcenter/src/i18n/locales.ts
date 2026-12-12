/**
 * The languages of the site, chosen by letters at the top (no flags: a language is not a country).
 * The same six as wimhofmethod.com. English is the source; every other language falls back to it.
 */
export const LOCALES = ["en", "de", "es", "fr", "nl", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** what the letters say */
export const LETTERS: Record<Locale, string> = { en: "EN", de: "DE", es: "ES", fr: "FR", nl: "NL", pt: "PT" };
/** each language named in itself, for screen readers and the tooltip */
export const LANGUAGE_NAME: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  nl: "Nederlands",
  pt: "Português",
};
/** the tag for <html lang> and for dates and numbers */
export const LANG_TAG: Record<Locale, string> = { en: "en", de: "de", es: "es", fr: "fr", nl: "nl", pt: "pt-BR" };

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
