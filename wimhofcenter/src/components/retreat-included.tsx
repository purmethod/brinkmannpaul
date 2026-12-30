import Link from "next/link";
import { QEFYR_URL, retreatIncluded, type RetreatRow } from "@/content/retreat";
import { rich } from "@/i18n/rich";
import type { Locale } from "@/i18n/locales";

/** What every weekend holds (food, the climb, the waterfall) and for whom: two short lists. */
export function RetreatIncluded({ locale = "en", className = "", level = 2 }: { locale?: Locale; className?: string; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  const qefyr = (
    <a href={QEFYR_URL} target="_blank" rel="noreferrer" className="link text-ink" lang="en">
      QEFYR
    </a>
  );
  const list = (rows: RetreatRow[]) => (
    <ul className="hairline">
      {rows.map((r) => (
        <li key={r.key} data-row={r.key} className="border-b border-line py-5">
          <p className="text-[17px]">
            {r.href ? (
              <Link href={r.href} className="link tap">
                {r.title[locale]}
              </Link>
            ) : (
              r.title[locale]
            )}
          </p>
          <p className="mt-1 text-mute">{rich(r.text[locale], { qefyr })}</p>
        </li>
      ))}
    </ul>
  );
  return (
    <div id="included" className={`grid gap-14 md:grid-cols-2 md:gap-12 ${className}`}>
      <div>
        <H className="title mb-4">{retreatIncluded.title[locale]}</H>
        {list(retreatIncluded.rows)}
      </div>
      <div>
        <H className="title mb-4">{retreatIncluded.whoTitle[locale]}</H>
        {list(retreatIncluded.who)}
      </div>
    </div>
  );
}
