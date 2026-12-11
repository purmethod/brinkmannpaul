/**
 * The house's own QR encoder. The fingerprints were taken after an independent decoder read each code
 * back to its link; a change to the encoder that alters a code makes this fail.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { qrMatrix, qrSvg } from "../src/lib/qr.ts";

const fingerprint = (m: boolean[][]) =>
  createHash("sha256").update(m.map((r) => r.map((d) => (d ? "1" : "0")).join("")).join("\n")).digest("hex").slice(0, 16);

test("qr: the links of the house encode to the codes a decoder read back", () => {
  const known: [string, number, string][] = [
    ["https://wimhofcenter.com/retreats", 29, "78bc1bf350298996"],
    ["https://wimhofcenter.com/apply", 29, "290ecd7429b614b4"],
    ["https://wimhofcenter.com/retreats/weekend-2027-01-14", 33, "465ca173208a280a"],
    ["https://wimhofcenter.com/instructors/" + "a".repeat(60), 41, "43c13e16645a743e"],
  ];
  for (const [text, size, print] of known) {
    const m = qrMatrix(text);
    assert.equal(m.length, size, text);
    assert.equal(fingerprint(m), print, text);
  }
});

test("qr: finder patterns, timing lines and the dark module are where a reader looks", () => {
  const m = qrMatrix("https://wimhofcenter.com/retreats");
  const n = m.length;
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      assert.equal(m[r0 + r][c0 + c], ring !== 2, `finder at ${r0},${c0}`);
    }
  }
  for (let i = 8; i < n - 8; i++) {
    assert.equal(m[6][i], i % 2 === 0);
    assert.equal(m[i][6], i % 2 === 0);
  }
  assert.equal(m[n - 8][8], true);
});

test("qr: the SVG has a quiet zone and one shape per run; a too long text is refused", () => {
  const svg = qrSvg("https://wimhofcenter.com/apply");
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="592" height="592" viewBox="0 0 37 37"/);
  const runs = [...svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)].map((x) => x.slice(1).map(Number));
  const dark = qrMatrix("https://wimhofcenter.com/apply").flat().filter(Boolean).length;
  assert.equal(runs.reduce((sum, [, , len]) => sum + len, 0), dark, "every dark module drawn once");
  for (let i = 1; i < runs.length; i++) {
    const [x0, y0, len0] = runs[i - 1];
    const [x1, y1] = runs[i];
    assert.ok(y1 !== y0 || x1 > x0 + len0, "two runs in a row never touch");
  }
  assert.ok(runs.every(([x, y]) => x >= 4 && y >= 4 && x < 33 && y < 33), "a quiet zone of 4 modules");
  assert.throws(() => qrMatrix("x".repeat(107)), /106 bytes/);
  assert.equal(qrMatrix("x".repeat(106)).length, 41);
});
