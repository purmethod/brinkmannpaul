/**
 * A QR code for a short text (a link of the house), as an SVG: byte mode, error correction level M
 * (about 15 % of the code may be dirty or covered), versions 1 to 6, up to 106 bytes. Written from
 * the QR standard (ISO/IEC 18004) so the house needs no package for it.
 */

// level M, per version: error correction codewords per block, and the data codewords of each block
const BLOCKS: Record<number, { ec: number; data: number[] }> = {
  1: { ec: 10, data: [16] },
  2: { ec: 16, data: [28] },
  3: { ec: 26, data: [44] },
  4: { ec: 18, data: [32, 32] },
  5: { ec: 24, data: [43, 43] },
  6: { ec: 16, data: [27, 27, 27, 27] },
};
// the centre of the one alignment pattern of versions 2 to 6
const ALIGN: Record<number, number> = { 2: 18, 3: 22, 4: 26, 5: 30, 6: 34 };

// ───────────── Reed–Solomon over GF(256), polynomial x^8 + x^4 + x^3 + x^2 + 1

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}
const mul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

/** The generator polynomial of degree n, highest power first (its leading 1 left out). */
function generator(n: number): number[] {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j];
      next[j + 1] ^= mul(g[j], EXP[i]);
    }
    g = next;
  }
  return g.slice(1);
}

function errorCorrection(data: number[], n: number): number[] {
  const g = generator(n);
  const rem = new Array(n).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem.shift()!;
    rem.push(0);
    for (let i = 0; i < n; i++) rem[i] ^= mul(g[i], factor);
  }
  return rem;
}

// ───────────── the codewords

function codewords(bytes: Uint8Array, version: number): number[] {
  const { ec, data } = BLOCKS[version];
  const capacity = data.reduce((a, b) => a + b, 0);
  const bits: number[] = [];
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(0b0100, 4); // byte mode
  put(bytes.length, 8);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const out: number[] = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; out.length < capacity; pad ^= 0xec ^ 0x11) out.push(pad);

  // split into blocks, each with its own error correction, then interleave
  const blocks: number[][] = [];
  let at = 0;
  for (const n of data) {
    blocks.push(out.slice(at, at + n));
    at += n;
  }
  const ecc = blocks.map((b) => errorCorrection(b, ec));
  const result: number[] = [];
  for (let i = 0; i < Math.max(...data); i++) for (const b of blocks) if (i < b.length) result.push(b[i]);
  for (let i = 0; i < ec; i++) for (const e of ecc) result.push(e[i]);
  return result;
}

// ───────────── the matrix

type Matrix = { size: number; dark: boolean[][]; fixed: boolean[][] };

function blank(version: number): Matrix {
  const size = version * 4 + 17;
  const grid = () => Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  return { size, dark: grid(), fixed: grid() };
}

function set(m: Matrix, row: number, col: number, dark: boolean) {
  m.dark[row][col] = dark;
  m.fixed[row][col] = true;
}

function functionPatterns(m: Matrix, version: number) {
  const { size } = m;
  // finders with their light separators
  for (const [r0, c0] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const row = r0 + r;
        const col = c0 + c;
        if (row < 0 || col < 0 || row >= size || col >= size) continue;
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        set(m, row, col, ring !== 2 && ring !== 4);
      }
    }
  }
  // timing
  for (let i = 8; i < size - 8; i++) {
    set(m, 6, i, i % 2 === 0);
    set(m, i, 6, i % 2 === 0);
  }
  // alignment
  const a = ALIGN[version];
  if (a) {
    for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(m, a + r, a + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  }
  // the format areas, written later, and the dark module
  for (let i = 0; i <= 8; i++) {
    if (!m.fixed[8][i]) set(m, 8, i, false);
    if (!m.fixed[i][8]) set(m, i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    set(m, 8, size - 1 - i, false);
    set(m, size - 1 - i, 8, false);
  }
  set(m, size - 8, 8, true);
}

function placeData(m: Matrix, data: number[]) {
  const { size } = m;
  let bit = 0;
  const total = data.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // the vertical timing column is skipped
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const col = right - j;
        const goingUp = ((right + 1) & 2) === 0;
        const row = goingUp ? size - 1 - vert : vert;
        if (m.fixed[row][col]) continue;
        m.dark[row][col] = bit < total ? ((data[bit >>> 3] >>> (7 - (bit & 7))) & 1) === 1 : false;
        bit++;
      }
    }
  }
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function applyMask(m: Matrix, mask: number) {
  for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) if (!m.fixed[r][c] && MASKS[mask](r, c)) m.dark[r][c] = !m.dark[r][c];
}

function formatBits(m: Matrix, mask: number) {
  const data = (0b00 << 3) | mask; // level M
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const on = (i: number) => ((bits >>> i) & 1) === 1;
  const { size } = m;
  // around the top-left finder (row, col)
  for (let i = 0; i <= 5; i++) set(m, i, 8, on(i));
  set(m, 7, 8, on(6));
  set(m, 8, 8, on(7));
  set(m, 8, 7, on(8));
  for (let i = 9; i < 15; i++) set(m, 8, 14 - i, on(i));
  // the copy beside the other two finders
  for (let i = 0; i < 8; i++) set(m, 8, size - 1 - i, on(i));
  for (let i = 8; i < 15; i++) set(m, size - 15 + i, 8, on(i));
  set(m, size - 8, 8, true);
}

/** The standard's penalty: long runs, 2×2 blocks, finder-like patterns, imbalance of dark and light. */
function penalty(m: Matrix): number {
  const { size, dark } = m;
  let score = 0;
  const line = (get: (i: number, j: number) => boolean) => {
    for (let i = 0; i < size; i++) {
      let run = 1;
      for (let j = 1; j <= size; j++) {
        if (j < size && get(i, j) === get(i, j - 1)) run++;
        else {
          if (run >= 5) score += run - 2;
          run = 1;
        }
      }
      for (let j = 0; j + 10 < size + 1; j++) {
        const seq = Array.from({ length: 11 }, (_, k) => (j + k < size ? get(i, j + k) : false));
        const s = seq.map((d) => (d ? "1" : "0")).join("");
        if (s === "10111010000" || s === "00001011101") score += 40;
      }
    }
  };
  line((i, j) => dark[i][j]);
  line((i, j) => dark[j][i]);
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const d = dark[r][c];
      if (d === dark[r][c + 1] && d === dark[r + 1][c] && d === dark[r + 1][c + 1]) score += 3;
    }
  }
  const count = dark.flat().filter(Boolean).length;
  score += Math.floor(Math.abs(count * 20 - size * size * 10) / (size * size)) * 10;
  return score;
}

/** The modules of the code, true for dark, row by row. */
export function qrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const version = [1, 2, 3, 4, 5, 6].find((v) => {
    const capacity = BLOCKS[v].data.reduce((a, b) => a + b, 0);
    return 4 + 8 + bytes.length * 8 <= capacity * 8;
  });
  if (!version) throw new Error("Too long for a QR code here (106 bytes at most).");
  const data = codewords(bytes, version);
  let best: Matrix | null = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const m = blank(version);
    functionPatterns(m, version);
    placeData(m, data);
    applyMask(m, mask);
    formatBits(m, mask);
    const s = penalty(m);
    if (s < bestScore) {
      best = m;
      bestScore = s;
    }
  }
  return best!.dark;
}

/** The code as an SVG, black on white, with the quiet zone of four modules around it. */
export function qrSvg(text: string): string {
  const dark = qrMatrix(text);
  const n = dark.length;
  const q = 4;
  let path = "";
  for (let r = 0; r < n; r++) {
    // one shape per run of dark modules in a row: a smaller file, no hairline seams when printed
    for (let c = 0; c < n; ) {
      if (!dark[r][c]) { c++; continue; }
      let run = 1;
      while (c + run < n && dark[r][c + run]) run++;
      path += `M${c + q} ${r + q}h${run}v1h-${run}z`;
      c += run;
    }
  }
  const s = n + q * 2;
  // vector for any print size; the width and height are only what a viewer opens it at
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s * 16}" height="${s * 16}" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
