import type { ReactNode } from "react";
import { WordsProvider } from "@/i18n/words";
import { uiEn } from "@/i18n/ui-en";

/**
 * A page that exists only in English: marked as English, so a screen reader reads it in English
 * and a page in Arabic does not turn it right to left.
 */
export function InEnglish({ children }: { children: ReactNode }) {
  return (
    <div lang="en" dir="ltr">
      <WordsProvider words={{ ui: uiEn }}>{children}</WordsProvider>
    </div>
  );
}
