/**
 * Where the cells of a honeycomb sit, for every width.
 *
 * The field: flat-top hexagons in staggered columns. Column 0 and column n+1 are cut by the edges of
 * the screen (a part of a hex shows on the left and on the right); columns 1…n are whole. A cell sits
 * at column c and half-row r, and r has the parity of c: odd columns are half a hex lower.
 *
 * "calm": a few cells here and there, like a comb the bees are still filling: pairs and single cells,
 * empty cells between them, a pale-honey or pale-ice cell now and then (no words, only colour). The
 * pattern repeats every `h` half-rows, so a new cell on the page simply takes the next place.
 * "dense": every whole column in reading order, with a gap now and then (an index, like the studies).
 */

export type Slot = readonly [c: number, r: number];
export type TintTone = "sun" | "glacier" | "ice";
export type Tint = readonly [c: number, r: number, tone: TintTone];
export type Pattern = { h: number; slots: readonly Slot[]; tints: readonly Tint[] };

/** the layouts, by number of whole columns; CSS picks one by the width the honeycomb has */
export const LAYOUTS = [2, 3, 4, 5, 6, 7] as const;
export type Layout = (typeof LAYOUTS)[number];

const SIX: Pattern = {
  h: 16,
  slots: [[1, 1], [2, 2], [4, 2], [5, 3], [6, 6], [3, 7], [1, 9], [2, 10], [5, 9], [6, 12], [4, 12], [3, 15]],
  tints: [[3, 3, "sun"], [0, 6, "ice"], [7, 9, "glacier"], [2, 14, "sun"]],
};

export const CALM: Record<Layout, Pattern> = {
  // a phone: two whole columns, a part of a hex at either edge
  2: {
    h: 16,
    slots: [[1, 1], [2, 2], [2, 6], [1, 9], [2, 10], [1, 13]],
    tints: [[3, 3, "sun"], [0, 6, "glacier"], [3, 11, "ice"], [0, 14, "sun"]],
  },
  3: {
    h: 16,
    slots: [[1, 1], [2, 2], [3, 5], [2, 8], [1, 9], [3, 11], [2, 14]],
    tints: [[3, 3, "sun"], [4, 8, "glacier"], [0, 12, "ice"]],
  },
  4: {
    h: 16,
    slots: [[1, 1], [2, 2], [4, 4], [3, 7], [1, 9], [2, 10], [4, 12], [3, 15]],
    tints: [[3, 3, "sun"], [5, 7, "glacier"], [0, 12, "ice"], [4, 16, "sun"]],
  },
  5: {
    h: 16,
    slots: [[1, 1], [2, 2], [4, 2], [5, 3], [3, 7], [1, 9], [2, 10], [5, 9], [4, 12], [3, 15]],
    tints: [[3, 3, "sun"], [0, 6, "ice"], [6, 8, "glacier"], [2, 14, "sun"]],
  },
  6: SIX,
  // a wide screen: the six-column comb, one column further in, with air on the left
  7: {
    h: SIX.h,
    slots: SIX.slots.map(([c, r]) => [c + 1, r + 1] as const),
    tints: SIX.tints.map(([c, r, t]) => [c + 1, r + 1, t] as const),
  },
};

/** the place of cell i in the calm pattern */
export function calmSlot(i: number, n: Layout): { c: number; r: number } {
  const p = CALM[n];
  const [c, r] = p.slots[i % p.slots.length];
  return { c, r: r + Math.floor(i / p.slots.length) * p.h };
}

/** the coloured empty cells of the calm pattern, down to just below the last cell */
export function calmTints(count: number, n: Layout): { c: number; r: number; tone: TintTone }[] {
  if (!count) return [];
  const p = CALM[n];
  const last = calmSlot(count - 1, n).r;
  const blocks = Math.floor((count - 1) / p.slots.length) + 1;
  const out: { c: number; r: number; tone: TintTone }[] = [];
  for (let b = 0; b < blocks; b++) {
    for (const [c, r, tone] of p.tints) if (r + b * p.h <= last + 1) out.push({ c, r: r + b * p.h, tone });
  }
  return out;
}

/** dense: the whole columns in reading order; now and then a place stays empty, never the first two */
export function denseSlots(count: number, n: Layout): { c: number; r: number }[] {
  const out: { c: number; r: number }[] = [];
  for (let band = 0, k = 0; out.length < count; band++) {
    for (let c = 1; c <= n && out.length < count; c++, k++) {
      const skip = k > 1 && (c * 7 + band * 5) % 9 === 0;
      if (!skip) out.push({ c, r: band * 2 + (c % 2 ? 1 : 2) });
    }
  }
  return out;
}
