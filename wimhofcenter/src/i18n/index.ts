import { FORMAT_TAG, PLURAL_FORMS, type Locale } from "./locales.ts";
import { en, type LocaleMessages, type Messages } from "./messages/en.ts";
import { de } from "./messages/de.ts";
import { es } from "./messages/es.ts";
import { fr } from "./messages/fr.ts";
import { nl } from "./messages/nl.ts";
import { pl } from "./messages/pl.ts";
import { ar } from "./messages/ar.ts";
import { ru } from "./messages/ru.ts";

export type { Messages } from "./messages/en.ts";

/** a language over English: what it has translated, and English where it has not (yet) */
function over(base: unknown, own: unknown): unknown {
  if (own === undefined) return base;
  if (!base || typeof base !== "object" || Array.isArray(base) || !own || typeof own !== "object") return own;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(own as Record<string, unknown>)) out[k] = over((base as Record<string, unknown>)[k], v);
  return out;
}
const withEnglish = (own: LocaleMessages) => over(en, own) as Messages;

export const MESSAGES: Record<Locale, Messages> = {
  en,
  de: withEnglish(de),
  es: withEnglish(es),
  fr: withEnglish(fr),
  nl: withEnglish(nl),
  pl: withEnglish(pl),
  ar: withEnglish(ar),
  ru: withEnglish(ru),
};

/**
 * "{n} places" + { n: 17 } → "17 places". A message with plural forms ("{n} miejsce|{n} miejsca|{n} miejsc")
 * takes the form for the number n (or places) in that language, in the order of PLURAL_FORMS.
 */
export function fill(text: string, values: Record<string, string | number>, locale?: Locale): string {
  if (text.includes("|")) {
    const forms = text.split("|");
    const n = Number(values.n ?? values.places);
    const rule = locale ? new Intl.PluralRules(FORMAT_TAG[locale]).select(n) : n === 1 ? "one" : "other";
    const order: Intl.LDMLPluralRule[] = locale ? PLURAL_FORMS[locale] : ["one", "other"];
    const i = order.indexOf(rule);
    text = forms[i >= 0 && i < forms.length ? i : forms.length - 1];
  }
  return text.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}
