#!/usr/bin/env node
// Builds the master thesis in its original layout: Paul's pages with photos, maps and
// spaced headings, set with the revised english text. Website book and pdf are the same pages.
//
//   node scripts/build_thesis.mjs
//
// Input:  thesis/master-thesis-en.md       the english edition, by section
//         thesis/layout.json               columns, headings and page numbers of the original
//         dist/master-thesis/pages/pNN.webp each original page with its words removed
//         (both written by scripts/thesis_extract.py from the original InDesign pdf)
// Output: dist/master-thesis/index.html    the book, turned by book.js
//         dist/assets/docs/paul-brinkmann-master-thesis-en.pdf
//
// The english text flows into the original text columns of its section; a section that
// does not fit is set slightly smaller. Needs Playwright with Chromium where it builds.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const md = fs.readFileSync(path.join(root, 'thesis/master-thesis-en.md'), 'utf8');
const layout = JSON.parse(fs.readFileSync(path.join(root, 'thesis/layout.json'), 'utf8'));
const outDir = path.join(root, 'dist/master-thesis');
const pdfPath = path.join(root, 'dist/assets/docs/paul-brinkmann-master-thesis-en.pdf');
const PDF_URL = '/assets/docs/paul-brinkmann-master-thesis-en.pdf';
const W = 595.28, H = 841.89;

// Pages 30 and 31 repeated pages 24 and 25 in the original; they are left out.
// The closing words come before the bibliography, as in the contents.
const ORDER = [...Array(56).keys()].map(i => i + 1).filter(n => n !== 30 && n !== 31);
ORDER.splice(ORDER.indexOf(54), 2, 55, 54);

// Which original pages carry the text of which section.
const SECTIONS = {
  'preface': [3], 'introduction': [4, 5], 'atmosphere': [6], 'population': [7], 'resource consumption': [8],
  'concrete': [9], 'climate protection?': [11], 'emissions': [12], 'the building sector': [14],
  'world population': [15], 'sand and gravel': [16, 17], 'steel': [18, 19], 'cement': [20, 21], 'soil': [22, 23],
  'availability and consumption': [24, 25], 'plastics': [26, 27], 'energy consumption in construction': [28, 29],
  'the throwaway society': [32, 33], 'the food situation': [34, 35], 'space?': [36, 37], 'marcus aurelius': [38, 39],
  'philosophy and the stoa': [40, 41], 'dopamine': [42, 43], 'outlook': [44, 45],
  'scenario i: the same building standard for everyone': [46, 47],
  'scenario ii: the same building standard for future generations': [48, 49],
  'scenario iii: migration to the north': [50, 51],
  'scenario iv: an ageing population, using germany as an example': [52, 53],
  'closing words': [55], 'bibliography': [54],
};

// The spaced headings, german → english.
const HEADINGS = {
  'WIE': 'HOW', 'ZUKUNFT': 'TO BUILD', 'BAUEN': 'THE FUTURE', 'PAUL BRINKMANN': 'PAUL BRINKMANN', 'INHALT': 'CONTENTS',
  'VORWORT': 'PREFACE', 'EINLEITUNG': 'INTRODUCTION', 'ATMOSPHÄRE': 'ATMOSPHERE',
  'AUSGEHEN MUSS MAN VON DEM WAS IST': 'AUSGEHEN MUSS MAN VON DEM, WAS IST', 'POPULATION': 'POPULATION',
  'RESSOURCENVERBRAUCH': 'RESOURCE CONSUMPTION', 'BETON': 'CONCRETE', 'KLIMASCHUTZ ?': 'CLIMATE PROTECTION ?',
  'EMISSIONEN': 'EMISSIONS', 'BAUWESEN': 'BUILDING SECTOR', 'WELTBEVÖLKERUNG': 'WORLD POPULATION',
  'SAND & KIES': 'SAND & GRAVEL', 'STAHL': 'STEEL', 'ZEMENT': 'CEMENT', 'BODEN': 'SOIL',
  'VERFÜGBARKEIT & KONSUM': 'AVAILABILITY & CONSUMPTION', 'KUNSTSTOFF UND PLASTIK': 'PLASTICS',
  'ENERGIEVERBRAUCH BAUWESEN': 'ENERGY USE IN CONSTRUCTION', 'WEGWERFGESELLSCHAFT': 'THROWAWAY SOCIETY',
  'ERNÄHRUNGSSITUATION': 'FOOD SITUATION', 'WIEVIEL': 'HOW MUCH', 'RAUM ?': 'SPACE ?',
  'MARCUS AURELIUS': 'MARCUS AURELIUS', 'PHILOSOPHIE': 'PHILOSOPHY', 'STOA': 'STOA', 'DOPAMIN': 'DOPAMINE',
  'WIE ZUKUNFT': 'HOW TO BUILD', 'SZENARIO I': 'SCENARIO I', 'SZENARIO II': 'SCENARIO II',
  'SZENARIO III': 'SCENARIO III', 'SZENARIO IV': 'SCENARIO IV', 'LITERATUR': 'BIBLIOGRAPHY',
  'SCHLUSSWORT': 'CLOSING WORDS', 'RESPECT': 'RESPECT', 'MOTHER': 'MOTHER', 'NATURE': 'NATURE',
};
const CAPTIONS = { 'Wassertropfen auf Löwenzahn': 'water drops on a dandelion' };
const COVER_JUSTIFY = { 'ZUKUNFT': true, 'BAUEN': true };

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/\[(\d+)\]/g, '<sup>$1</sup>')
  .replace(/(https?:\/\/[^\s)]+)/g, '<a href="$1" rel="noreferrer">$1</a>');
const pt = v => `${Math.round(v * 100) / 100}pt`;

// ---- the text, by section ----------------------------------------------------------
const [, front, body] = md.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
const meta = Object.fromEntries(front.split('\n').map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
const text = {};
let key = null;
const romanUp = s => s.replace(/^scenario ([iv]+)/, (m, r) => `Scenario ${r.toUpperCase()}`);
for (const raw of body.split('\n\n').map(b => b.trim()).filter(Boolean)) {
  if (raw.startsWith('# ')) { key = raw.slice(2); text[key] = []; continue; }
  if (raw.startsWith('## ')) {
    key = raw.slice(3); text[key] = [];
    if (key.startsWith('scenario')) text[key].push({ t: 'p', html: esc(romanUp(key)) });
    continue;
  }
  if (raw.startsWith('> ')) {
    const q = raw.slice(2).match(/^(.*?)\s+(Werner Sobek) \[(\d+)\]$/);
    text[key].push({ t: 'p', html: inline(q ? q[1] : raw.slice(2)) });
    if (q) text[key].push({ t: 'p', html: `${q[2]}<sup>${q[3]}</sup>` });
  } else if (/^\[\d+\] /.test(raw)) {
    for (const l of raw.split('\n')) {
      const [, n, rest] = l.match(/^\[(\d+)\] (.*)$/);
      text[key].push({ t: 'ref', html: `<span class="ref-no">(${n})</span><span>${inline(rest)}</span>` });
    }
  } else text[key].push({ t: 'p', html: inline(raw) });
}
for (const k of Object.keys(SECTIONS)) if (!text[k] || !text[k].length) throw new Error(`no text for section "${k}"`);
for (const k of Object.keys(text)) if (text[k].length && !SECTIONS[k]) throw new Error(`section "${k}" has no pages`);

// ---- page css (screen and print) ----------------------------------------------------------
const pageCss = `
.page{position:relative;width:${W}pt;height:${H}pt;overflow:hidden;background:#fff;color:#1b1b1b;
  font-family:Arial,Helvetica,sans-serif;box-sizing:border-box}
.page .bg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-drag:none}
.page .col{position:absolute;font-size:10pt;line-height:12pt;text-align:justify;hyphens:auto;-webkit-hyphens:auto}
.page .col p{margin:0 0 12pt}
.page .col p:last-child{margin-bottom:0}
.page sup{font-size:.65em;line-height:0;vertical-align:.45em;margin-left:.08em}
.page a{color:inherit;text-decoration:none}
.page .col a{word-break:break-all}
.page .ref{display:grid;grid-template-columns:24pt 1fr;text-align:left;margin:0 0 7pt}
.page .hd{position:absolute;display:flex;font-size:14pt;line-height:14pt;color:#101010;white-space:nowrap}
.page .hd span{display:block;text-align:center}
.page .hd.v{transform:translate(-50%,-50%) rotate(-90deg)}
.page .cap{position:absolute;font-size:5.6pt;line-height:6pt;white-space:nowrap;color:#101010;transform:translate(-50%,-50%) rotate(-90deg)}
.page .folio{position:absolute;font-size:10pt;line-height:12pt}
.page .toc{position:absolute;left:119.2pt;top:192pt;width:300pt;font-size:10pt;line-height:12pt}
.page .toc a{display:grid;grid-template-columns:20pt 1fr 40pt;height:24pt}
.page .toc a span:last-child{text-align:right}
.page .toc a.two{height:36pt}
.page .toc small{display:block;font-size:10pt;color:#6a6a63}
.page .beuys{position:absolute;font-size:9pt;line-height:11pt;color:#6a6a63;white-space:nowrap;transform:translateX(-50%)}
`;

// ---- lay the text into the original columns ------------------------------------------------
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${pageCss}</style></head><body></body></html>`);
const byPage = Object.fromEntries(layout.map(p => [p.page, p]));
const cellsOf = en => [...en].map(ch => (ch === ' ' ? '&nbsp;' : esc(ch)));
const row = (cells, pitch) => cells.map(c => `<span style="width:${pt(pitch)}">${c}</span>`).join('');

// The facing page's heading is stored with every page; only the one centred here is set.
const onPage = h => h.dir === 'v' || (h.cx > 0 && h.cx < W);

function headingGeometry(h, n) {
  const key = h.text.trim();
  const en = HEADINGS[key];
  if (!en) throw new Error(`no english heading for "${key}" (page ${n})`);
  const cells = cellsOf(en);
  if (h.dir === 'v') return { cells, pitch: h.pitch, v: true };
  let pitch = h.pitch;
  if (n === 1 && COVER_JUSTIFY[key]) pitch = (380.9 - 214.4 + 12) / cells.length;
  let width = pitch * cells.length;
  let left = h.cx - width / 2;
  // never wider than the original letter spacing, and always whole on one page: a heading
  // that ran across the spread (one must start from what is) is set on its first page only
  if (width > W - 48) { pitch = (W - 48) / cells.length; width = pitch * cells.length; left = 24; }
  if (left < 24) left = 24;
  if (left + width > W - 24) left = W - 24 - width;
  return { cells, pitch, left, width, top: h.top - 1.2 };
}

function heading(h, n) {
  const g = headingGeometry(h, n);
  if (g.v) return `<div class="hd v" style="left:${pt((h.x0 + h.x1) / 2)};top:${pt(h.cy)};width:${pt(g.pitch * g.cells.length)}" aria-hidden="true">${row(g.cells, g.pitch)}</div>`;
  return `<div class="hd" style="left:${pt(g.left)};top:${pt(g.top)}" aria-hidden="true">${row(g.cells, g.pitch)}</div>`;
}

const BIB_BOTTOM = 800;
const jobs = Object.entries(SECTIONS).map(([k, pages]) => ({
  key: k, blocks: text[k],
  cols: pages.flatMap(n => byPage[n].columns.map(c => {
    let y = c.top - 1.5;
    const bottom = k === 'bibliography' ? BIB_BOTTOM : c.bottom + 1.5;
    // an english heading that reaches into the top of a column pushes the column down
    for (const h of byPage[n].headings.filter(onPage)) {
      const g = headingGeometry(h, n);
      if (g.v || g.top > y + 14 || g.top + 16 < y) continue;
      if (g.left < c.x1 && g.left + g.width > c.x0) y = Math.max(y, g.top + 26);
    }
    return { page: n, x: c.x0, y, w: c.x1 - c.x0 + 0.5, h: bottom - y };
  })),
}));
const flowed = await page.evaluate(jobs => {
  const result = {};
  for (const job of jobs) {
    for (const size of [10, 9.6, 9.2, 8.8, 8.4, 8]) {
      // measured inside a .page, so that the page css (paragraph spacing) applies
      const host = document.createElement('section');
      host.className = 'page';
      host.style.height = 'auto';
      document.body.append(host);
      const boxes = job.cols.map(c => {
        const d = document.createElement('div');
        d.className = 'col';
        Object.assign(d.style, { position: 'relative', width: c.w + 'pt', height: c.h + 'pt', fontSize: size + 'pt', lineHeight: (size * 1.2) + 'pt', overflow: 'hidden' });
        host.append(d);
        return d;
      });
      const fits = b => b.scrollHeight <= b.clientHeight + 0.5;
      const make = blk => {
        const e = document.createElement(blk.t === 'ref' ? 'div' : 'p');
        if (blk.t === 'ref') e.className = 'ref';
        e.innerHTML = blk.html;
        return e;
      };
      const queue = job.blocks.slice();
      let bi = 0, ok = true;
      while (queue.length) {
        const blk = queue.shift();
        const box = boxes[bi];
        if (!box) { ok = false; break; }
        const e = make(blk);
        box.append(e);
        if (fits(box)) continue;
        e.remove();
        let placed = false;
        if (blk.t === 'p') {
          const words = blk.html.split(' ');
          const probe = document.createElement('p');
          box.append(probe);
          let lo = 1, hi = words.length - 1, best = 0;
          while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            probe.innerHTML = words.slice(0, mid).join(' ');
            if (fits(box)) { best = mid; lo = mid + 1; } else hi = mid - 1;
          }
          if (best > words.length - 4) best = words.length - 4;
          if (best >= 6) {
            probe.innerHTML = words.slice(0, best).join(' ');
            probe.style.textAlignLast = 'justify';
            queue.unshift({ t: 'p', html: words.slice(best).join(' ') });
            placed = true;
          } else probe.remove();
        }
        if (!placed) queue.unshift(blk);
        bi += 1;
      }
      const html = boxes.map(b => b.innerHTML);
      host.remove();
      if (ok) { result[job.key] = { size, html }; break; }
      if (size === 8) throw new Error(`section "${job.key}" does not fit its pages`);
    }
  }
  return result;
}, jobs);

// ---- build the pages ---------------------------------------------------------------------------
// Chapter 3 is a quote by Joseph Beuys: it keeps his german words, then his name and the translation.
const BEUYS = { de: '„Ausgehen muss man von dem, was ist.“', en: 'One must start from what is.' };
const contents = [
  { label: 'Preface', start: 3 }, { label: 'Introduction', start: 4 },
  { label: BEUYS.de, sub: `Joseph Beuys · ${BEUYS.en}`, start: 6 },
  { label: 'World population and resources', start: 15 }, { label: 'How much space does a person need?', start: 36 },
  { label: 'How should we build in the future?', start: 44 }, { label: 'Closing words', start: 55 }, { label: 'Bibliography', start: 54 },
];
const newIndex = n => ORDER.indexOf(n);
const pages = ORDER.map((n, i) => {
  const L = byPage[n];
  const parts = [];
  for (const h of L.headings.filter(onPage)) {
    parts.push(heading(h, n));
    if (h.text.trim() === 'AUSGEHEN MUSS MAN VON DEM WAS IST') {
      const g = headingGeometry(h, n);
      parts.push(`<span class="beuys" style="left:${pt(g.left + g.width / 2)};top:${pt(g.top + 24)}">Joseph Beuys · ${esc(BEUYS.en)}</span>`);
    }
  }
  for (const c of L.captions) {
    const en = CAPTIONS[c.text];
    if (en) parts.push(`<span class="cap" style="left:${pt(c.x0 + 3)};top:${pt((c.top + c.bottom) / 2)}">${esc(en)}</span>`);
  }
  const sec = Object.entries(SECTIONS).find(([, ps]) => ps.includes(n));
  if (sec) {
    const job = jobs.find(j => j.key === sec[0]);
    const f = flowed[sec[0]];
    job.cols.forEach((c, ci) => {
      if (c.page !== n || !f.html[ci]) return;
      parts.push(`<div class="col" style="left:${pt(c.x)};top:${pt(c.y)};width:${pt(c.w)};height:${pt(c.h)};font-size:${f.size}pt;line-height:${pt(f.size * 1.2)}">${f.html[ci]}</div>`);
    });
  }
  if (n === 2) {
    parts.push(`<nav class="toc" aria-label="contents">${contents.map((t, k) => {
      const idx = newIndex(t.start);
      return `<a href="#p${idx + 1}" data-go="${idx}"${t.sub ? ' class="two"' : ''}><span>${k + 1}.</span><span>${esc(t.label)}${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</span><span>${idx + 1}</span></a>`;
    }).join('')}</nav>`);
  }
  const right = i % 2 === 0;
  if (L.folio) parts.push(right
    ? `<span class="folio" style="right:${pt(W - 559.3)};top:${pt(L.folio.top - 1)}">${i + 1}</span>`
    : `<span class="folio" style="left:${pt(36)};top:${pt(L.folio.top - 1)}">${i + 1}</span>`);
  return { n, i, parts };
});

const render = forPrint => pages.map(({ n, i, parts }) => {
  const src = `${forPrint ? '/master-thesis/' : ''}pages/p${String(n).padStart(2, '0')}.webp`;
  return `<section class="page" id="p${i + 1}" aria-label="page ${i + 1} of ${pages.length}"><img class="bg" src="${src}" alt=""${forPrint ? '' : ' loading="lazy"'} decoding="async">${parts.join('')}</section>`;
}).join('\n');

// ---- pdf: the same pages, images served from dist/ ------------------------------------------------
await page.route('http://book.local/**', route => route.fulfill({ path: path.join(root, 'dist', decodeURIComponent(new URL(route.request().url()).pathname)) }));
await page.goto('http://book.local/master-thesis/book.css');
await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(meta.title)} · ${esc(meta.author)}</title>
<style>@page{size:${W}pt ${H}pt;margin:0}html,body{margin:0}${pageCss}.page{page-break-after:always}</style></head><body>${render(true)}</body></html>`, { waitUntil: 'load' });
await page.evaluate(() => Promise.all([...document.images].map(im => im.decode().catch(() => 0))));
// Chromium stores a webp in a pdf without compression; as jpeg it keeps the file small.
await page.evaluate(async () => {
  for (const im of document.images) {
    const c = document.createElement('canvas');
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d').drawImage(im, 0, 0);
    im.src = c.toDataURL('image/jpeg', 0.78);
    await im.decode().catch(() => 0);
  }
});
await page.pdf({ path: pdfPath, width: '210mm', height: '297mm', printBackground: true, preferCSSPageSize: true, tagged: true });
await browser.close();

// ---- site page --------------------------------------------------------------------------------------
fs.mkdirSync(outDir, { recursive: true });
const desc = 'The master thesis of paul brinkmann, m.sc., university of stuttgart: how much space does a person need, and how should we build in the future? Leaf through the book or download the pdf.';
fs.writeFileSync(path.join(outDir, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(meta.title)} · master thesis · paul brinkmann, m.sc.</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="https://brinkmannpaul.com/master-thesis/">
<meta property="og:type" content="book">
<meta property="og:site_name" content="paul brinkmann">
<meta property="og:url" content="https://brinkmannpaul.com/master-thesis/">
<meta property="og:title" content="${esc(meta.title)} · master thesis">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://brinkmannpaul.com/assets/og-image.jpg">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23fff'/%3E%3Cpath d='M17 14h14c10 0 16 4 16 12 0 5-3 9-8 10 7 1 11 5 11 12 0 10-7 15-19 15H17V14zm10 9v10h4c4 0 6-2 6-5s-2-5-6-5h-4zm0 19v12h5c5 0 7-2 7-6 0-4-2-6-7-6h-5z' fill='%23111111'/%3E%3C/svg%3E">
<link rel="stylesheet" href="book.css?v=2">
<style>${pageCss}</style>
</head>
<body>
<a class="skip-link" href="#book">skip to the book</a>
<header class="book-head">
  <a href="/#master-thesis">paul brinkmann, m.sc.</a>
  <span>master thesis</span>
  <a href="${PDF_URL}" download>download pdf</a>
</header>
<main class="book" id="book" tabindex="-1" aria-label="${esc(meta.title)}, master thesis, ${pages.length} pages">
<div class="stage"><div class="spread">
${render(false)}
</div></div>
</main>
<nav class="book-controls" aria-label="pages" hidden>
  <button class="turn prev" type="button" aria-label="previous page">←</button>
  <span class="count" aria-live="polite"></span>
  <button class="turn next" type="button" aria-label="next page">→</button>
</nav>
<noscript><p class="book-note">scroll to read every page, or <a href="${PDF_URL}">download the pdf</a>.</p></noscript>
<script src="book.js?v=3" defer></script>
</body>
</html>
`);
const smaller = Object.entries(flowed).filter(([, f]) => f.size < 10).map(([k, f]) => `${k} ${f.size}pt`);
console.log(`master thesis: ${pages.length} pages · pdf ${Math.round(fs.statSync(pdfPath).size / 1024)} KB${smaller.length ? ' · set smaller: ' + smaller.join(', ') : ''}`);
