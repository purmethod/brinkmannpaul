import type { CSSProperties } from "react";

// Big uppercase headings (.display, .headline) shrink only when their longest word would not fit
// the column: "КОНФИДЕНЦИАЛЬНОСТЬ" on a phone, "AANSPRAKELIJKHEIDSVERKLARING" anywhere.
// Widths are the heading face's uppercase advances in em, measured; anything else counts 0.65.
const WIDTHS: [number, string][] = [
  [0.175, "'"],
  [0.2, "’"],
  [0.25, "IÎÏÍ,"],
  [0.275, "."],
  [0.3, ";"],
  [0.35, "1:!()“\""],
  [0.375, "„"],
  [0.4, "-"],
  [0.475, "–"],
  [0.5, "7«»"],
  [0.525, "35689?"],
  [0.55, "FZŹŻ2"],
  [0.575, "EJLTÉÈÊËĘ0Г"],
  [0.6, "CGPQRSYÇĆŚ4ЕЁ"],
  [0.625, "BDHKOUVXÖÜÔÛÙÓÚ"],
  [0.65, "NÑŁŃБВЗРТЬЯ"],
  [0.675, "AÄÀÂÁĄ"],
  [0.7, "MУЧ&"],
  [0.725, "КСХЭ"],
  [0.75, "АИЙЛНПЦЪ"],
  [0.775, "О"],
  [0.825, "Ф"],
  [0.875, "WД"],
  [0.925, "МЫ"],
  [0.975, "Ш"],
  [1, "Щ"],
  [1.025, "Ю"],
  [1.075, "Ж"],
];
const WIDTH = new Map(WIDTHS.flatMap(([w, cs]) => [...cs].map((c) => [c, w] as const)));

/** The longest word of `text` in em, as the heading face sets it in capitals. */
export function longestWord(text: string): number {
  let longest = 0;
  for (const word of text.toLocaleUpperCase().split(/[\s\u00ad]+/)) {
    let w = 0;
    for (const c of word) w += WIDTH.get(c) ?? 0.65;
    longest = Math.max(longest, w);
  }
  return longest;
}

/** Style for a .fit heading inside a .room: its font never grows past what its longest word allows. */
export function fit(text: string, style?: CSSProperties): CSSProperties {
  return { ...style, ["--fit" as string]: (longestWord(text) * 1.03 + 0.05).toFixed(2) };
}
