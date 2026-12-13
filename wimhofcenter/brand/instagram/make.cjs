// Instagram profile picture for the Wim Hof Center, from the site as it is now: the honeycomb, the ink and the orange,
// WIM HOF / CENTER in Barlow Bold (the house type). Run from this folder: node make.cjs → 1080×1080 PNG + SVG, and a round preview.
const fs = require("fs");
const { chromium } = require("playwright");
const font = (f) => fs.readFileSync(f).toString("base64");
const FONTS = `@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${font("barlow-700.woff2")}) format("woff2")}
`;
const C = { ink: "#003846", sun: "#faa61a", sea: "#106373", frost: "#ecf2f3", ice: "#dbe8ea", glacier: "#9cc5ca", white: "#ffffff" };
const S = 1080, cx = S / 2, cy = S / 2;
const hex = (x, y, r) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i; return `${(x + r * Math.cos(a)).toFixed(2)},${(y + r * Math.sin(a)).toFixed(2)}`; }).join(" ");

function svg(v) {
  const R = v.R, gap = v.gap, r = R - gap / Math.sqrt(3);
  const cells = [];
  for (let q = -4; q <= 4; q++) for (let k = -4; k <= 4; k++) {
    const x = cx + q * 1.5 * R, y = cy + k * Math.sqrt(3) * R + (Math.abs(q) % 2 ? (Math.sqrt(3) * R) / 2 : 0);
    if (q === 0 && k === 0) continue;
    if (Math.hypot(x - cx, y - cy) > S) continue;
    cells.push(`<polygon points="${hex(x, y, r)}" fill="${v.cell}"/>`);
  }
  const W = v.textW;
  const lines = v.lines.map((l) => `<text x="${cx - W / 2}" y="${cy + l.y}" textLength="${W}" lengthAdjust="spacing" style="font-family:${l.f};font-weight:${l.w};font-size:${l.size}px" fill="${l.fill}">${l.t}</text>`).join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
  <style>${FONTS}</style>
  <rect width="${S}" height="${S}" fill="${v.bg}"/>
  ${cells.join("\n  ")}
  <polygon points="${hex(cx, cy, r)}" fill="${v.center}"/>
  ${lines}
</svg>`;
}

const two = (top, bottom) => [
  { t: "WIM HOF", f: "B", w: 700, size: 146, y: -21, fill: top },
  { t: "CENTER", f: "B", w: 700, size: 146, y: 123, fill: bottom },
];
const variants = {
  // A: the orange of the site's buttons as the middle hex, on the ink honeycomb
  orange: { bg: "#0d4b59", cell: C.ink, center: C.sun, R: 405, gap: 18, textW: 566, lines: two(C.ink, C.ink) },
  // C: calm, like the pages: frost cells with white lines, the ink hex in the middle
  light: { bg: C.white, cell: C.frost, center: C.ink, R: 405, gap: 18, textW: 566, lines: two(C.white, C.sun) },
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: S, height: S }, deviceScaleFactor: 1 });
  for (const [k, v] of Object.entries(variants)) {
    const s = svg(v);
    fs.writeFileSync(`wimhofcenter-instagram-${k}.svg`, s);
    await p.setContent(`<html><body style="margin:0">${s}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    // natural widths, to see how much each line is spread
    const nat = await p.evaluate(() => [...document.querySelectorAll("text")].map((t) => { const c = t.cloneNode(true); c.removeAttribute("textLength"); t.parentNode.appendChild(c); const w = c.getComputedTextLength(); c.remove(); return `${t.textContent}:${w.toFixed(0)}`; }));
    console.log(k, nat.join("  "));
    await p.screenshot({ path: `wimhofcenter-instagram-${k}.png`, clip: { x: 0, y: 0, width: S, height: S } });
  }
  // how it looks on Instagram: round, at profile size and small in the feed
  const imgs = Object.keys(variants).map((k) => `data:image/png;base64,${fs.readFileSync(`wimhofcenter-instagram-${k}.png`).toString("base64")}`);
  await p.setViewportSize({ width: 900, height: 560 });
  await p.setContent(`<html><body style="margin:0;padding:24px;background:#fff;font-family:sans-serif">${imgs.map((src, i) => `<div style="display:inline-block;margin:0 24px 24px 0;text-align:center">
    <img src="${src}" style="width:240px;height:240px;border-radius:50%;display:block"><div style="margin-top:12px">
    <img src="${src}" style="width:110px;height:110px;border-radius:50%"> <img src="${src}" style="width:56px;height:56px;border-radius:50%"> <img src="${src}" style="width:32px;height:32px;border-radius:50%"></div><div>${["orange","light"][i]}</div></div>`).join("")}</body></html>`);
  await p.waitForTimeout(300);
  await p.screenshot({ path: "preview-round.png" });
  await b.close();
})();
