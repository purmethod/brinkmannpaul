import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CombOpen } from "@/components/comb-open";
import { HexFilm } from "@/components/hex-film";
import { LAYOUTS, calmBelow, calmGaps, calmPlaces, calmTintsAround, denseSlots, spread, type TintTone } from "@/components/comb-layout";

export type Tone = "sun" | "deep" | "sea" | "glacier" | "ice" | "cream" | "navy";

export type Cell = {
  key: string;
  eyebrow?: ReactNode;
  /** without a title and with an image: the hex is the picture alone (say what it shows in `label`) */
  title?: ReactNode;
  /** a long title gets a smaller size, so it still fits the hex */
  long?: boolean;
  /** the small line may take two balanced lines where the hex is too narrow for one (a long eyebrow) */
  wrap?: boolean;
  text?: ReactNode;
  href?: string;
  /** another site: opens in a new tab */
  external?: boolean;
  /** the id of the text behind the hex (a Sheet): opening the hex lays that text over the page */
  sheet?: string;
  /** a picture filling the hex (cover); with words, they sit on a dark veil */
  image?: string | null;
  /** for a picture alone: the larger picture it opens (otherwise `image` itself) */
  full?: string;
  /** for a picture alone: the part the hexagon keeps, as a CSS position ("50% 40%"); the centre otherwise */
  focus?: string;
  /** what the hex is called when its own words are not enough (for a picture alone: what it shows) */
  label?: string;
  /** for a picture alone: a short silent film that plays in the hex over and over (`image` is its first frame, shown to those who ask for less motion); opened large, it plays large */
  video?: string;
  /** for a picture alone: who took it and its licence, under the picture when it is opened large (a licence asks for it); never a description */
  credit?: string;
  titleClass?: string;
  /** the page's own title: this cell's title is the h1 */
  h1?: boolean;
  /** sits against the cell before it: cells that join form one piece of comb (the four pillars) */
  join?: boolean;
  /** a colour of its own, instead of the one the comb would choose; the cells around keep clear of it */
  tone?: Tone;
  /** the key of another cell: the two trade the colours the comb chose for them, all else stays */
  swap?: string;
  /** the key of another cell: this one wears the colour the comb chose for that one, all else stays */
  like?: string;
  /**
   * sits in the empty comb instead of taking the next place of the pattern (calm only): near the top, in the first free
   * place between the cells around it; or, given another cell's key, hanging below that cell, never straight down in a line
   */
  gap?: boolean | string;
};

const DARK: Tone[] = ["deep", "sea", "navy"];

/** the faint colours of the cells between: lighter than any cell of the comb */
export type BetweenTint = "sun" | "glacier" | "sea";
/** the colour of the text a cell between opens */
export const BETWEEN_SHEET: Record<BetweenTint, Tone> = { sun: "cream", glacier: "glacier", sea: "ice" };

/**
 * A cell between the cells: a question in a faintly coloured hex of the empty comb, opening a text
 * (a Sheet). It takes a free place of its own and leaves the places and colours of the comb alone.
 */
export type Between = { key: string; title: ReactNode; sheet: string; tint: BetweenTint };

/** the colours a cell can take */
const PALETTE: Tone[] = ["sun", "sea", "glacier", "cream", "deep", "ice", "navy"];
/** colours that look alike side by side: the two darkest blues, the two palest */
const FAMILY: Record<Tone, string> = { sun: "sun", sea: "sea", glacier: "pale", ice: "pale", cream: "cream", deep: "dark", navy: "dark" };

type Pattern = "calm" | "dense";

/** how far down the comb a cell in the empty comb sits (`gap`): a tenth of the way, among the first cells */
const GAP_AT = 0.1;
/** the questions between the cells: from a little below the middle of the comb to its end */
const BETWEEN_FROM = 0.45;

/** where each cell sits, for every layout */
function placesOf(cells: Pick<Cell, "key" | "join" | "gap">[], pattern: Pattern) {
  return LAYOUTS.map((n) => {
    if (pattern !== "calm") return denseSlots(cells.length, n);
    const all = calmPlaces(cells.map((c) => Boolean(c.join)), n);
    const free = cells.flatMap((c, i) => (c.gap ? [i] : []));
    if (!free.length) return all;
    // the others take the pattern's places as if it were not there; it takes the free place nearest the top
    const rest = cells.flatMap((c, i) => (c.gap ? [] : [i]));
    const own = calmPlaces(rest.map((i) => Boolean(cells[i].join)), n);
    const clear = own.filter((_, k) => cells[rest[k]].join || cells[rest[k + 1]]?.join);
    const tints = calmTintsAround(own, n, clear);
    // hanging below a named cell first; the others in the first free places near the top
    const hung: ({ c: number; r: number } | null)[] = [];
    for (const i of free) {
      const gap = cells[i].gap;
      const taken = [...tints, ...hung.filter((p) => p !== null)];
      hung.push(typeof gap === "string" ? calmBelow(own, taken, n, rest.findIndex((j) => cells[j].key === gap), clear) : null);
    }
    const loose = calmGaps(own, [...tints, ...hung.filter((p) => p !== null)], n, free.filter((_, k) => !hung[k]).map(() => GAP_AT), clear);
    const gaps = hung.map((p) => p ?? loose.shift());
    if (gaps.some((p) => !p)) return all;
    const out = [...all];
    rest.forEach((i, k) => (out[i] = own[k]));
    free.forEach((i, k) => (out[i] = gaps[k]!));
    return out;
  });
}

/**
 * A film that plays by itself in its hex: silent, inline, over and over, cut as the picture is. Its file is
 * the largest thing on the page, so it gets its address only as it comes near (HexFilm); without JavaScript at once.
 */
const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function filmTag(src: string, focus?: string) {
  const at = focus ? ` style="object-position:${attr(focus)}"` : "";
  const tag = (where: string) => `<video ${where}="${attr(src)}" autoplay muted loop playsinline disablepictureinpicture preload="auto"${at}></video>`;
  return `${tag("data-src")}<noscript>${tag("src")}</noscript>`;
}

/** a seeded random number between 0 and 1: the same page always grows the same colours */
function randomFrom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The colour of every cell, chosen by the comb itself, as at random, the way a comb fills: no cell
 * the colour of a cell beside it (on any width), nor of the family of one (the two dark blues, the
 * two pale ones), nor of the cell just before it; the colours used least are the likeliest next.
 * A picture keeps its own look and is no neighbour by colour.
 */
export function combTones(cells: Pick<Cell, "key" | "image" | "join" | "tone" | "swap" | "gap" | "like">[], pattern: Pattern = "calm"): Tone[] {
  const places = placesOf(cells, pattern);
  const random = randomFrom(cells.map((c) => c.key).join("|"));
  const used = Object.fromEntries(PALETTE.map((t) => [t, 0])) as Record<Tone, number>;
  const tones: Tone[] = [];
  const seen = (i: number) => !cells[i].image;
  const beside = (i: number, j: number) =>
    places.some((p) => {
      const dc = Math.abs(p[i].c - p[j].c);
      const dr = Math.abs(p[i].r - p[j].r);
      return (dc === 1 && dr === 1) || (dc === 0 && dr === 2);
    });
  cells.forEach((cell, i) => {
    if (cell.tone) {
      // its own colour: the cells before it chose around it already
      tones.push(cell.tone);
      if (seen(i)) used[cell.tone]++;
      return;
    }
    const near = new Set<Tone>();
    for (let j = 0; j < i; j++) {
      if (!seen(j)) continue;
      if (beside(i, j) || j >= i - 2) near.add(tones[j]);
    }
    // a cell further on with a colour of its own is kept clear of too
    for (let j = i + 1; j < cells.length; j++) {
      const own = cells[j].tone;
      if (own && seen(j) && (beside(i, j) || j <= i + 2)) near.add(own);
    }
    const families = new Set([...near].map((t) => FAMILY[t]));
    let pool = PALETTE.filter((t) => !near.has(t) && !families.has(FAMILY[t]));
    if (!pool.length) pool = PALETTE.filter((t) => !near.has(t));
    if (!pool.length) pool = PALETTE;
    const weights = pool.map((t) => 1 / (1 + used[t]) ** 2);
    let r = random() * weights.reduce((a, b) => a + b, 0);
    let k = 0;
    while (k < pool.length - 1 && (r -= weights[k]) > 0) k++;
    tones.push(pool[k]);
    if (seen(i)) used[pool[k]]++;
  });
  cells.forEach((cell, i) => {
    const j = cell.swap ? cells.findIndex((c) => c.key === cell.swap) : -1;
    if (j >= 0) [tones[i], tones[j]] = [tones[j], tones[i]];
  });
  cells.forEach((cell, i) => {
    const j = cell.like ? cells.findIndex((c) => c.key === cell.like) : -1;
    if (j >= 0) tones[i] = tones[j];
  });
  return tones;
}

/** the colour of each text behind a hex: the colour of the hex that opens it */
export function sheetTones(cells: Pick<Cell, "key" | "image" | "sheet" | "join" | "tone" | "swap" | "gap" | "like">[], pattern: Pattern = "calm"): Record<string, Tone> {
  const tones = combTones(cells, pattern);
  return Object.fromEntries(cells.flatMap((c, i) => (c.sheet ? [[c.sheet, tones[i]]] : [])));
}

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
  between = [],
}: {
  cells: Cell[];
  /** questions in the empty comb between the cells (calm only) */
  between?: Between[];
  top?: number | string;
  label?: string;
  /** "none" when the same things are told again below with their own headings */
  headingLevel?: 2 | 3 | "none";
  pattern?: Pattern;
}) {
  const places = placesOf(cells, pattern);
  const tones = combTones(cells, pattern);
  // a cell in a group: it joins the one before, or the next joins it
  const grouped = cells.map((c, i) => Boolean(c.join || cells[i + 1]?.join));
  const tints = LAYOUTS.map((n, l) => (pattern === "calm" ? calmTintsAround(places[l], n, places[l].filter((_, i) => grouped[i])) : []));
  const tintCount = Math.max(0, ...tints.map((t) => t.length));
  const gaps = LAYOUTS.map((n, l) =>
    pattern === "calm" ? calmGaps(places[l], tints[l], n, spread(between.length, BETWEEN_FROM), places[l].filter((_, i) => grouped[i])) : [],
  );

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
          const tone = tones[i];
          const ring = DARK.includes(tone) || cell.image ? "#faa61a" : "#003846";
          const body = (
            <>
              {photo ? (
                <div className="hex hex-photo" role="img" aria-label={cell.label}>
                  {/* fetched as it comes near, a screen or more ahead: not every picture of the page at the start */}
                  {/* eslint-disable-next-line @next/next/no-img-element -- already cut and packed at the size of a hex */}
                  <img className="hex-image" src={cell.image ?? undefined} alt="" loading="lazy" decoding="async" draggable={false} style={{ objectPosition: cell.focus }} />
                  {cell.video ? (
                    // written as HTML, so muted and playsinline are in the page itself (a phone plays it only so)
                    <span className="hex-video" aria-hidden="true" dangerouslySetInnerHTML={{ __html: filmTag(cell.video, cell.focus) }} />
                  ) : null}
                </div>
              ) : (
                <div
                  className={`hex tone-${tone}`}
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
                  {cell.eyebrow ? <span className={`hex-eyebrow ${typeof cell.eyebrow === "string" && cell.eyebrow.length > 16 ? "is-long" : ""} ${cell.wrap ? "may-wrap" : ""}`}>{cell.eyebrow}</span> : null}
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
                // a picture opens large, a hexagon grown out of its hex (Zoom); without JavaScript, the picture itself
                <a
                  className="cell-link"
                  href={cell.full ?? cell.image!}
                  data-zoom=""
                  data-focus={cell.focus}
                  data-credit={cell.credit}
                  data-video={cell.video}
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
                ) : cell.href.startsWith("#") ? (
                  // a place on this page: the browser goes there, at every tap (a Link stays where it is once the address has the #)
                  <a className="cell-link" href={cell.href} aria-label={cell.label}>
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
        {between.map((b, j) => {
          // its own free place in every layout; a layout with no room for it hides it
          const pos: Record<string, number | string> = {};
          LAYOUTS.forEach((n, l) => {
            const g = gaps[l][j];
            pos[`--c${n}`] = g ? g.c : 0;
            pos[`--r${n}`] = g ? g.r : 0;
            pos[`--d${n}`] = g ? "block" : "none";
          });
          return (
            <li key={`between-${b.key}`} className="cell cell-between" style={pos as CSSProperties}>
              <a className="cell-link" href={`#${b.sheet}`} data-sheet={b.sheet} aria-haspopup="dialog">
                <div className={`hex between-${b.tint}`}>
                  <span className="hex-title block is-between">{b.title}</span>
                  <span className="hex-plus" aria-hidden="true" />
                </div>
                <svg className="hex-ring" viewBox="0 0 100 86.6025" preserveAspectRatio="none" aria-hidden="true">
                  <polygon
                    points="27.5 4.33 72.5 4.33 95 43.3 72.5 82.27 27.5 82.27 5 43.3"
                    fill="none"
                    stroke="#003846"
                    strokeWidth="3"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </a>
            </li>
          );
        })}
      </ul>
      <CombOpen />
      {cells.some((c) => c.video) ? <HexFilm /> : null}
    </div>
  );
}
