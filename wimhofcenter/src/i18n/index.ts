import type { Locale } from "./locales.ts";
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

export { fill } from "./fill.ts";
