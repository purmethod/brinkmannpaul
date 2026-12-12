import type { ReactNode } from "react";

/**
 * A page that exists only in English: marked as English, so a screen reader reads it in English
 * and a page in Arabic does not turn it right to left.
 */
export function InEnglish({ children }: { children: ReactNode }) {
  return (
    <div lang="en" dir="ltr">
      {children}
    </div>
  );
}
