import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CombOpen } from "@/components/comb-open";
import { LAYOUTS, calmSlot, calmTints, denseSlots, type TintTone } from "@/components/comb-layout";

export type Tone = "sun" | "deep" | "sea" | "glacier" | "ice" | "cream" | "navy";

export type Cell = {
  key: string;
  tone: Tone;
  eyebrow?: ReactNode;
  /** without a title and with an image: the hex is the picture alone (say what it shows in `label`) */
  title?: ReactNode;
  /** a long title gets a smaller size, so it still fits the hex */
  long?: boolean;
  text?: ReactNode;
  href?: string;
  /** another site: opens in a new tab */
  external?: boolean;
  /** the id of the text behind the hex (a Sheet): opening the hex lays that text over the page */
  sheet?: string;
  /** a picture filling the hex (cover); with words, they sit on a dark veil */
  image?: string | null;
  /** what the hex is called when its own words are not enough (for a picture alone: what it shows) */
  label?: string;
  /** for a picture alone: who took it (and its licence), under the picture when it is opened large */
  credit?: string;
  titleClass?: string;
  /** the page's own title: this cell's title is the h1 */
  h1?: boolean;
};

const DARK: Tone[] = ["deep", "sea", "navy"];

/** the colours of the empty cells that are tinted: a breath of honey, of glacier, of ice */
const TINT: Record<TintTone, string> = {
  sun: "rgb(250 166 26 / 0.2)",
  glacier: "rgb(156 197 202 / 0.38)",
  ice: "rgb(219 232 234 / 0.95)",
};

/**
 * A field of hexagons, all the same size, edge to edge: a part of a hex shows at either edge of the
 * screen. The cells with words take their places in the field ("calm": here and there, with empty
 * cells around them; "dense": one after the other), so a new thing on the page is one more cell.
 * The empty cells are the pale honeycomb behind; now and then one is tinted, with no words. As you
 * scroll, the comb grows hex by hex, the pale cells and the ones with words (CombOpen); a picture
 * opens large out of its hex (Zoom).
 */
export function Honeycomb({
  cells,
  top = 0,
  label,
  headingLevel = 2,
  pattern = "calm",
}: {
  cells: Cell[];
  top?: number | string;
  label?: string;
  /** "none" when the same things are told again below with their own headings */
  headingLevel?: 2 | 3 | "none";
  pattern?: "calm" | "dense";
}) {
  const places = LAYOUTS.map((n) => (pattern === "calm" ? cells.map((_, i) => calmSlot(i, n)) : denseSlots(cells.length, n)));
  const tints = LAYOUTS.map((n) => (pattern === "calm" ? calmTints(cells.length, n) : []));
  const tintCount = Math.max(0, ...tints.map((t) => t.length));

  const vars: Record<string, string | number> = { "--top": typeof top === "number" ? `${top}px` : top };
  LAYOUTS.forEach((n, l) => {
    const last = Math.max(0, ...places[l].map((p) => p.r), ...tints[l].map((p) => p.r));
    // empty honeycomb below the last cell, fading out
    vars[`--rows${n}`] = last + 4;
  });

  const level = headingLevel === "none" ? "span" : headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="comb-frame" data-comb="">
      {/* the pale comb, grown hex by hex as you scroll (CombOpen) */}
      <div className="comb-field" aria-hidden="true" />
      <ul className="comb" style={vars as CSSProperties} aria-label={label}>
        {cells.map((cell, i) => {
          const pos: Record<string, number> = {};
          LAYOUTS.forEach((n, l) => {
            pos[`--c${n}`] = places[l][i].c;
            pos[`--r${n}`] = places[l][i].r;
          });
          const H = cell.h1 ? "h1" : level;
          const photo = Boolean(cell.image) && !cell.title;
          const ring = DARK.includes(cell.tone) || cell.image ? "#faa61a" : "#003846";
          const body = (
            <>
              {photo ? (
                <div className="hex hex-photo" role="img" aria-label={cell.label} style={{ backgroundImage: `url(${cell.image})` }} />
              ) : (
                <div
                  className={`hex tone-${cell.tone}`}
                  style={
                    cell.image
                      ? {
                          backgroundImage: `linear-gradient(rgb(0 56 70 / 0.3), rgb(0 56 70 / 0.7)), url(${cell.image})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                          color: "#fff",
                        }
                      : undefined
                  }
                >
                  {cell.eyebrow ? <span className={`hex-eyebrow ${typeof cell.eyebrow === "string" && cell.eyebrow.length > 16 ? "is-long" : ""}`}>{cell.eyebrow}</span> : null}
                  {cell.title ? <H className={`hex-title block ${cell.long ? "is-long" : ""} ${cell.titleClass ?? ""}`}>{cell.title}</H> : null}
                  {cell.text ? <span className="hex-text">{cell.text}</span> : null}
                  {cell.sheet ? <span className="hex-plus" aria-hidden="true" /> : null}
                </div>
              )}
              {cell.href || cell.sheet || photo ? (
                <svg className="hex-ring" viewBox="0 0 100 86.6025" preserveAspectRatio="none" aria-hidden="true">
                  <polygon
                    points="27.5 4.33 72.5 4.33 95 43.3 72.5 82.27 27.5 82.27 5 43.3"
                    fill="none"
                    stroke={ring}
                    strokeWidth="3"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : null}
            </>
          );
          return (
            <li key={cell.key} className="cell" style={pos as CSSProperties}>
              {photo && !cell.sheet ? (
                // a picture opens large, out of its hex (Zoom); without JavaScript, the picture itself
                <a
                  className="cell-link"
                  href={cell.image!}
                  data-zoom=""
                  data-caption={[cell.label, cell.credit].filter(Boolean).join(" · ")}
                  aria-haspopup="dialog"
                  aria-label={cell.label}
                >
                  {body}
                </a>
              ) : cell.sheet ? (
                <a className="cell-link" href={`#${cell.sheet}`} data-sheet={cell.sheet} aria-haspopup="dialog" aria-label={cell.label}>
                  {body}
                </a>
              ) : cell.href ? (
                cell.external ? (
                  <a className="cell-link" href={cell.href} target="_blank" rel="noopener noreferrer" aria-label={cell.label}>
                    {body}
                  </a>
                ) : (
                  <Link className="cell-link" href={cell.href} aria-label={cell.label}>
                    {body}
                  </Link>
                )
              ) : (
                body
              )}
            </li>
          );
        })}
        {Array.from({ length: tintCount }, (_, j) => {
          // one element per tinted place; a layout with fewer of them hides the rest
          const pos: Record<string, number | string> = {};
          LAYOUTS.forEach((n, l) => {
            const t = tints[l][j];
            pos[`--c${n}`] = t ? t.c : 0;
            pos[`--r${n}`] = t ? t.r : 0;
            pos[`--d${n}`] = t ? "block" : "none";
            pos[`--t${n}`] = TINT[t ? t.tone : "ice"];
          });
          return (
            <li key={`tint-${j}`} className="cell cell-tint" style={pos as CSSProperties} aria-hidden="true">
              <div className="hex" />
            </li>
          );
        })}
      </ul>
      <CombOpen />
    </div>
  );
}
