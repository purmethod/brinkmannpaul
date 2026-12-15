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

/** `count` heights, spread evenly over the comb from `from` (a share of its height) down to its end */
export const spread = (count: number, from = 0): number[] => Array.from({ length: count }, (_, j) => from + ((1 - from) * (j + 0.6)) / count);

/**
 * Free places between the calm cells, one at each height in `at` (shares of the comb's height, in
 * order): whole columns only (never cut by the edge), on no cell and no tint, never against a group
 * (`clear`) and never against each other, each further down than the one before. Fewer come back
 * when the comb has no room for all.
 */
export function calmGaps(places: readonly Place[], tints: readonly Place[], n: Layout, at: readonly number[], clear: readonly Place[] = []): Place[] {
  if (!at.length || !places.length) return [];
  const last = Math.max(...places.map((q) => q.r));
  const taken = [...places, ...tints];
  const free: Place[] = [];
  for (let r = 1; r <= last; r++)
    for (let c = 1; c <= n; c++) {
      const p = { c, r };
      if (r % 2 === c % 2 && !taken.some((q) => overlaps(q, p)) && !clear.some((q) => touches(q, p))) free.push(p);
    }
  const out: Place[] = [];
  for (const share of at) {
    const pool = free.filter((p) => !out.some((q) => overlaps(q, p) || touches(q, p)) && (!out.length || p.r > out[out.length - 1].r));
    if (!pool.length) break;
    const target = last * share;
    pool.sort((a, b) => Math.abs(a.r - target) - Math.abs(b.r - target) || a.c - b.c);
    out.push(pool[0]);
  }
  return out;
}

/**
 * A free place in the empty comb for a cell that hangs below another (`anchor`, its index in `places`):
 * touching it from below, on no cell and no tint, never against a group (`clear`). Paul: organic, not
 * straight down, so never the third of three touching cells in a straight line, the fewest cells right
 * above or below it, beside the anchor rather than under it, then the nearest to the cell after the
 * anchor. None when no such place is free.
 */
export function calmBelow(places: readonly Place[], tints: readonly Place[], n: Layout, anchor: number, clear: readonly Place[] = []): Place | null {
  const a = places[anchor];
  if (!a) return null;
  const next = places[anchor + 1];
  const taken = [...places, ...tints];
  const on = (c: number, r: number) => places.some((q) => q.c === c && q.r === r);
  const inLine = (p: Place) =>
    [[0, 2], [1, 1], [1, -1]].some(([dc, dr]) => {
      const at = (k: number) => on(p.c + k * dc, p.r + k * dr);
      return (at(-1) && at(-2)) || (at(-1) && at(1)) || (at(1) && at(2));
    });
  const stacked = (p: Place) => places.filter((q) => q.c === p.c && Math.abs(q.r - p.r) === 2).length;
  const far = (p: Place) => (next ? Math.hypot(p.c - next.c, (p.r - next.r) / 2) : 0);
  const options = [
    { c: a.c - 1, r: a.r + 1 },
    { c: a.c + 1, r: a.r + 1 },
    { c: a.c, r: a.r + 2 },
  ].filter((p) => p.c >= 1 && p.c <= n && !taken.some((q) => overlaps(q, p)) && !clear.some((q) => touches(q, p)));
  options.sort((x, y) => Number(inLine(x)) - Number(inLine(y)) || stacked(x) - stacked(y) || Number(x.c === a.c) - Number(y.c === a.c) || far(x) - far(y));
  return options[0] ?? null;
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

type Place = { c: number; r: number };
/** two hexes overlap: the same column less than a hex apart, or neighbouring columns less than half a hex apart */
const overlaps = (a: Place, b: Place) => (a.c === b.c && Math.abs(a.r - b.r) < 2) || (Math.abs(a.c - b.c) === 1 && Math.abs(a.r - b.r) < 1);
/** two hexes share an edge */
export const touches = (a: Place, b: Place) => {
  const dc = Math.abs(a.c - b.c);
  const dr = Math.abs(a.r - b.r);
  return (dc === 1 && dr === 1) || (dc === 0 && dr === 2);
};

/**
 * The places of a group, from its first cell: beside it half a hex lower, then under that, then back
 * beside it half a hex lower, and so on: a snake down two columns, each cell against the one before,
 * with air between (the four pillars: 1, 2 to its right, 3 under 2, 4 to the left under 3).
 */
function snake(head: Place, size: number): Place[] {
  const out = [head];
  let { c, r } = head;
  let right = true;
  for (let k = 1; k < size; k++) {
    if (k % 2) {
      c += right ? 1 : -1;
      r += 1;
      right = !right;
    } else r += 2;
    out.push({ c, r });
  }
  return out;
}

/**
 * The calm places, with groups: a cell that joins the one before it sits against it, the group a
 * snake down two columns (see snake), always starting on the left. A group stands on its own,
 * touching no other cell, and the cells after it take the next calm places that leave it so.
 */
export function calmPlaces(joins: readonly boolean[], n: Layout): Place[] {
  const out: Place[] = [];
  const grouped: Place[] = [];
  let k = 0;
  for (let i = 0; i < joins.length; ) {
    let size = 1;
    while (i + size < joins.length && joins[i + size]) size++;
    for (;; k++) {
      // the first of a group always on the left: at the right edge, it moves one column in
      const slot = calmSlot(k, n);
      const head = size > 1 && slot.c === n ? { c: n - 1, r: slot.r + 1 } : slot;
      const group = snake(head, size);
      const free = group.every((p) => !out.some((q) => overlaps(p, q)) && !grouped.some((q) => touches(p, q)));
      const apart = size === 1 || group.every((p) => !out.some((q) => touches(p, q)));
      if (free && apart) {
        out.push(...group);
        if (size > 1) grouped.push(...group);
        k++;
        break;
      }
    }
    i += size;
  }
  return out;
}

/**
 * The tinted empty cells around the calm places: down to just below the last cell, never under one,
 * and never against a group (`clear`), so the group reads as one piece.
 */
export function calmTintsAround(places: readonly Place[], n: Layout, clear: readonly Place[] = []): { c: number; r: number; tone: TintTone }[] {
  if (!places.length) return [];
  const p = CALM[n];
  const last = Math.max(...places.map((q) => q.r));
  const out: { c: number; r: number; tone: TintTone }[] = [];
  for (let b = 0; b * p.h <= last + 1; b++) {
    for (const [c, r, tone] of p.tints) {
      const t = { c, r: r + b * p.h, tone };
      if (t.r <= last + 1 && !places.some((q) => overlaps(q, t)) && !clear.some((q) => touches(q, t))) out.push(t);
    }
  }
  return out;
}
