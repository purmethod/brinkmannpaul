import { test } from "node:test";
import assert from "node:assert/strict";
import { CALM, LAYOUTS, calmBelow, calmSlot, calmTints, denseSlots } from "../src/components/comb-layout.ts";

const key = (c: number, r: number) => `${c}:${r}`;
/** two hexes overlap when they are in the same column less than a hex apart, or in neighbouring columns less than half a hex apart */
const overlap = (a: { c: number; r: number }, b: { c: number; r: number }) =>
  (a.c === b.c && Math.abs(a.r - b.r) < 2) || (Math.abs(a.c - b.c) === 1 && Math.abs(a.r - b.r) < 1);

test("honeycomb: every place is on the lattice, inside the screen, and no two cells share one", () => {
  for (const n of LAYOUTS) {
    const cells = Array.from({ length: 40 }, (_, i) => calmSlot(i, n));
    const tints = calmTints(40, n);
    for (const p of [...cells, ...tints]) assert.equal(((p.r % 2) + 2) % 2, p.c % 2, `layout ${n}: ${key(p.c, p.r)} is off the lattice`);
    for (const p of cells) assert.ok(p.c >= 1 && p.c <= n && p.r >= 0, `layout ${n}: a cell with words at ${key(p.c, p.r)} must be whole`);
    for (const p of tints) assert.ok(p.c >= 0 && p.c <= n + 1, `layout ${n}: a tint at ${key(p.c, p.r)} is off the screen`);
    const all = [...cells, ...tints];
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) assert.ok(!overlap(all[i], all[j]), `layout ${n}: ${key(all[i].c, all[i].r)} and ${key(all[j].c, all[j].r)} overlap`);
    // the cells go down the page in order, block by block
    for (let i = CALM[n].slots.length; i < cells.length; i++) assert.ok(cells[i].r > cells[i - CALM[n].slots.length].r);
  }
});

test("honeycomb: the first cells, top left, then half a hex lower to the right", () => {
  for (const n of LAYOUTS) {
    const [a, b] = [calmSlot(0, n), calmSlot(1, n)];
    assert.ok(b.c === a.c + 1 && b.r === a.r + 1, `layout ${n}: the second cell sits right of the first, half a hex lower`);
  }
});

test("honeycomb dense: reading order, gaps now and then, never overlapping", () => {
  for (const n of LAYOUTS) {
    const cells = denseSlots(30, n);
    assert.equal(cells.length, 30);
    assert.deepEqual(cells[0], { c: 1, r: 1 });
    for (let i = 0; i < cells.length; i++) {
      assert.ok(cells[i].c >= 1 && cells[i].c <= n);
      for (let j = i + 1; j < cells.length; j++) assert.ok(!overlap(cells[i], cells[j]));
    }
  }
});

test("honeycomb groups: the four pillars sit edge to edge, apart from the rest, and nothing overlaps", async () => {
  const { calmPlaces, calmTintsAround, touches } = await import("../src/components/comb-layout.ts");
  for (const n of LAYOUTS) {
    for (const at of [0, 3, 6, 9, 13]) {
      const joins = Array.from({ length: 30 }, (_, i) => i > at && i <= at + 3);
      const cells = calmPlaces(joins, n);
      const tints = calmTintsAround(cells, n, cells.slice(at, at + 4));
      for (const t of tints) assert.ok(!cells.slice(at, at + 4).some((g) => touches(g, t)), `layout ${n}: a tint at ${key(t.c, t.r)} leans on the group`);
      for (const p of cells) assert.ok(p.c >= 1 && p.c <= n && ((p.r % 2) + 2) % 2 === p.c % 2, `layout ${n}: ${key(p.c, p.r)} is off the lattice or cut`);
      const all = [...cells, ...tints];
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) assert.ok(!overlap(all[i], all[j]), `layout ${n}, group at ${at}: ${key(all[i].c, all[i].r)} and ${key(all[j].c, all[j].r)} overlap`);
      const group = cells.slice(at, at + 4);
      for (let m = 1; m < 4; m++) assert.ok(touches(group[m], group[m - 1]), `layout ${n}: pillar ${m + 1} touches pillar ${m}`);
      assert.ok(group[1].c === group[0].c + 1 && group[1].r === group[0].r + 1, `layout ${n}: 2 to the right of 1, half a hex lower`);
      assert.ok(group[2].c === group[1].c && group[2].r === group[1].r + 2, `layout ${n}: 3 under 2`);
      assert.ok(group[3].c === group[0].c && group[3].r === group[2].r + 1, `layout ${n}: 4 to the left of 3, half a hex lower`);
      assert.ok(!touches(group[0], group[2]) && !touches(group[0], group[3]) && !touches(group[1], group[3]), `layout ${n}: a snake, not a block`);
      cells.forEach((p, i) => {
        if (i >= at && i < at + 4) return;
        assert.ok(!group.some((g) => touches(g, p)), `layout ${n}: cell ${i} at ${key(p.c, p.r)} touches the group`);
      });
    }
    // without groups, the places are the calm pattern as before
    const plain = calmPlaces(Array(20).fill(false), n);
    plain.forEach((p, i) => assert.deepEqual(p, calmSlot(i, n)));
  }
});

test("honeycomb: a cell hanging below another sits beside it, never straight down in a line (Paul: organic)", () => {
  // phone: Wim, Choose your weekend, Live in the house further down the same column: the foundation goes to the left
  assert.deepEqual(calmBelow([{ c: 1, r: 1 }, { c: 2, r: 2 }, { c: 2, r: 6 }, { c: 1, r: 9 }], [], 2, 1), { c: 1, r: 3 });
  // wide: between it and the next cell, a V
  assert.deepEqual(calmBelow([{ c: 2, r: 2 }, { c: 4, r: 2 }, { c: 5, r: 3 }], [], 6, 0), { c: 3, r: 3 });
  // but not where it would make a diagonal of three with Wim: under Wim instead, a cluster of three
  assert.deepEqual(calmBelow([{ c: 1, r: 1 }, { c: 2, r: 2 }, { c: 4, r: 2 }, { c: 5, r: 3 }], [], 6, 1), { c: 1, r: 3 });
  // never the middle of three on a diagonal
  assert.deepEqual(calmBelow([{ c: 1, r: 1 }, { c: 2, r: 2 }, { c: 4, r: 4 }], [], 4, 1), { c: 1, r: 3 });
  // nothing free below it: none
  assert.equal(calmBelow([{ c: 1, r: 1 }, { c: 2, r: 2 }, { c: 1, r: 3 }, { c: 2, r: 4 }], [], 2, 1), null);
});
