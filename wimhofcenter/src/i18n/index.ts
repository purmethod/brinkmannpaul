import type { Locale } from "./locales";
import { en, type Messages } from "./messages/en";
import { de } from "./messages/de";
import { es } from "./messages/es";
import { fr } from "./messages/fr";
import { nl } from "./messages/nl";
import { pt } from "./messages/pt";

export type { Messages } from "./messages/en";

export const MESSAGES: Record<Locale, Messages> = { en, de, es, fr, nl, pt };

/** "{n} places" + { n: 17 } → "17 places" */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}
