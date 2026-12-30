import Link from "next/link";
import type { ReactNode } from "react";
import type { Tone } from "@/components/honeycomb";
import { SheetControl } from "@/components/sheet-control";

export type Sheet = {
  /** the hex that opens it points to #id */
  id: string;
  tone?: Tone;
  eyebrow?: ReactNode;
  title: ReactNode;
  paragraphs: ReactNode[];
  /** one way on: a page of ours, or a film, a book, a paper */
  more?: { label: string; href: string; external?: boolean };
  /** where the first way leads to a film, a book or a study: the way to the house beside it, quieter */
  then?: { label: string; href: string };
  sources?: { label: string; href: string }[];
};

/**
 * The texts behind the hexes. A hex is the teaser; opening it lays its text over the page, and
 * closing it (×, Esc, a tap beside it, back) returns to the honeycomb where the reader was.
 * Without JavaScript the texts are simply there below the honeycomb, and the hexes lead to them.
 */
export function Sheets({
  sheets,
  close,
  sourcesLabel,
  tones,
}: {
  sheets: Sheet[];
  close: string;
  sourcesLabel: string;
  /** the colour of the hex that opens each text (sheetTones), over the sheet's own */
  tones?: Record<string, Tone>;
}) {
  return (
    <div className="sheets">
      {sheets.map((s) => (
        <dialog key={s.id} id={s.id} className="sheet" aria-labelledby={`${s.id}-title`}>
          <div className="sheet-body">
            <button type="button" className="sheet-close" data-sheet-close="" aria-label={close}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4l12 12M16 4L4 16" />
              </svg>
            </button>
            {s.eyebrow ? (
              <p className="sheet-eyebrow eyebrow">
                <span className={`sheet-hex tone-${tones?.[s.id] ?? s.tone ?? "sun"}`} aria-hidden="true" />
                {s.eyebrow}
              </p>
            ) : null}
            <h2 id={`${s.id}-title`} className="sheet-title">
              {s.title}
            </h2>
            <div className="sheet-text">
              {s.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {s.more ? (
              <p className="sheet-more">
                {s.more.external ? (
                  <a className="btn btn-ink" href={s.more.href} target="_blank" rel="noopener noreferrer">
                    {s.more.label} <span aria-hidden="true">↗</span>
                  </a>
                ) : s.more.href.startsWith("#") ? (
                  // a place on this page: the browser goes there, at every tap (a Link stays where it is once the address has the #)
                  <a className="btn btn-ink" href={s.more.href}>
                    {s.more.label} <span aria-hidden="true">↓</span>
                  </a>
                ) : (
                  <Link className="btn btn-ink" href={s.more.href}>
                    {s.more.label} <span aria-hidden="true" className="flip-rtl">→</span>
                  </Link>
                )}
                {s.then ? (
                  <Link className="arrow-link" href={s.then.href}>
                    {s.then.label} <span aria-hidden="true" className="flip-rtl">→</span>
                  </Link>
                ) : null}
              </p>
            ) : null}
            {s.sources?.length ? (
              <p className="sheet-sources">
                <span className="eyebrow me-3 text-ink">{sourcesLabel}</span>
                {s.sources.map((src, i) => (
                  <span key={src.href}>
                    {i ? " · " : ""}
                    <a className="link" href={src.href} target="_blank" rel="noopener noreferrer">
                      {src.label}
                    </a>
                  </span>
                ))}
              </p>
            ) : null}
          </div>
        </dialog>
      ))}
      <SheetControl />
    </div>
  );
}
