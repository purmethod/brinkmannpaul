#!/usr/bin/env node
// Builds the master thesis in its original layout, in every language of the site: Paul's
// pages with photos, maps and spaced headings, set with the text of each language.
// Website book and pdf are the same pages.
//
//   node scripts/build_thesis.mjs            all languages that have a text
//   node scripts/build_thesis.mjs de en      only these
//
// Input:  thesis/master-thesis-<lang>.md    the text, by section (de: Paul's original, corrected)
//         thesis/languages.json             headings, contents and labels per language
//         thesis/layout.json                columns, headings and page numbers of the original
//         dist/master-thesis/pages/pNN.webp each original page with its words removed
//         (layout and pages written by scripts/thesis_extract.py from the original InDesign pdf)
// Output: dist/master-thesis/index.html      the language choice
//         dist/master-thesis/<lang>/index.html the book, turned by ../book.js
//         dist/assets/docs/paul-brinkmann-master-thesis-<lang>.pdf
//
// The text flows into the original text columns of its section; a section that does not
// fit is set slightly smaller. Needs Playwright with Chromium where it builds.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const layout = JSON.parse(fs.readFileSync(path.join(root, 'thesis/layout.json'), 'utf8'));
const LANGS = JSON.parse(fs.readFileSync(path.join(root, 'thesis/languages.json'), 'utf8'));
const available = LANGS.order.filter(l => fs.existsSync(path.join(root, `thesis/master-thesis-${l}.md`)));
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : available;
const bookDir = path.join(root, 'dist/master-thesis');
const pdfUrl = l => `/assets/docs/paul-brinkmann-master-thesis-${l}.pdf`;
const W = 595.28, H = 841.89;

// Pages 30 and 31 repeated pages 24 and 25 in the original; they are left out.
// The closing words come before the bibliography, as in the contents.
const ORDER = [...Array(56).keys()].map(i => i + 1).filter(n => n !== 30 && n !== 31);
ORDER.splice(ORDER.indexOf(54), 2, 55, 54);
const newIndex = n => ORDER.indexOf(n);

// Which original pages carry the text of which section (the keys after ## in the texts).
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
const CONTENT_STARTS = [3, 4, 6, 15, 36, 44, 55, 54];
// Chapter 3 is a quote by Joseph Beuys: in every language it keeps his german words.
const BEUYS_KEY = 'AUSGEHEN MUSS MAN VON DEM WAS IST';
const BEUYS = { heading: 'AUSGEHEN MUSS MAN VON DEM, WAS IST', quote: '„Ausgehen muss man von dem, was ist.“' };
const CAPTION_DE = 'Wassertropfen auf Löwenzahn';
const COVER_JUSTIFY = { 'ZUKUNFT': true, 'BAUEN': true };

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/\[(\d+)\]/g, '<sup>$1</sup>')
  .replace(/(https?:\/\/[^\s)]+)/g, '<a href="$1" rel="noreferrer">$1</a>')
  .replace(/\n/g, '<br>');
const pt = v => `${Math.round(v * 100) / 100}pt`;
const byPage = Object.fromEntries(layout.map(p => [p.page, p]));

// ---- the text of one language, by section ---------------------------------------------
function readText(lang) {
  const md = fs.readFileSync(path.join(root, `thesis/master-thesis-${lang}.md`), 'utf8');
  const [, front, body] = md.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = Object.fromEntries(front.split('\n').map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  const text = {};
  let key = null;
  for (const raw of body.split('\n\n').map(b => b.trim()).filter(b => b && !b.startsWith('<!--'))) {
    if (raw.startsWith('# ')) { key = raw.slice(2); text[key] = []; continue; }
    if (raw.startsWith('## ')) { key = raw.slice(3); text[key] = []; continue; }
    if (raw.startsWith('> ')) {
      const q = raw.slice(2).match(/^(.*?)\s+(Werner Sobek|Вернер Зобек|فيرنر زوبك) \[(\d+)\]$/s);
      text[key].push({ t: 'p', html: inline(q ? q[1] : raw.slice(2)) });
      if (q) text[key].push({ t: 'p', html: `${esc(q[2])}<sup>${q[3]}</sup>` });
    } else if (/^\[\d+\] /.test(raw)) {
      for (const l of raw.split('\n')) {
        const [, n, rest] = l.match(/^\[(\d+)\] (.*)$/);
        text[key].push({ t: 'ref', html: `<span class="ref-no">(${n})</span><span>${inline(rest)}</span>` });
      }
    } else text[key].push({ t: 'p', html: inline(raw) });
  }
  for (const k of Object.keys(SECTIONS)) if (!text[k] || !text[k].length) throw new Error(`${lang}: no text for section "${k}"`);
  for (const k of Object.keys(text)) if (text[k].length && !SECTIONS[k]) throw new Error(`${lang}: section "${k}" has no pages`);
  return { meta, text };
}

// ---- page css (screen and print) ----------------------------------------------------------
const pageCss = `
.page{position:relative;width:${W}pt;height:${H}pt;overflow:hidden;background:#fff;color:#1b1b1b;
  font-family:Arial,Helvetica,sans-serif;box-sizing:border-box}
.page .bg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-drag:none}
.page .col{position:absolute;font-size:10pt;line-height:12pt;text-align:justify;hyphens:auto;-webkit-hyphens:auto}
.page .col p{margin:0 0 12pt}
.page .col p:last-child{margin-bottom:0}
.page sup{font-size:.65em;line-height:0;vertical-align:.45em;margin-left:.08em;margin-right:.08em}
.page a{color:inherit;text-decoration:none}
.page .col a{word-break:break-all;unicode-bidi:embed;direction:ltr}
.page .ref{display:grid;grid-template-columns:24pt 1fr;text-align:start;margin:0 0 7pt}
.page .hd{position:absolute;display:flex;font-size:14pt;line-height:14pt;color:#101010;white-space:nowrap;direction:ltr}
.page .hd span{display:block;text-align:center}
.page .hd.ex{width:100%;height:14pt}
.page .hd.ex span{position:absolute;top:0}
.page .hd.v{transform:translate(-50%,-50%) rotate(-90deg)}
.page .hd.word{display:block;transform:translateX(-50%);word-spacing:.6em;direction:rtl}
.page .hd.word.v{transform:translate(-50%,-50%) rotate(-90deg)}
.page .cap{position:absolute;font-size:5.6pt;line-height:6pt;white-space:nowrap;color:#101010;transform:translate(-50%,-50%) rotate(-90deg)}
.page .folio{position:absolute;font-size:10pt;line-height:12pt;direction:ltr}
.page .toc{position:absolute;left:119.2pt;top:192pt;width:330pt;font-size:10pt;line-height:12pt}
.page .toc a{display:grid;grid-template-columns:20pt 1fr 40pt;min-height:24pt}
.page .toc a span:last-child{text-align:end}
.page .toc small{display:block;font-size:10pt;color:#6a6a63;margin-bottom:12pt}
.page .beuys{position:absolute;font-size:9pt;line-height:11pt;color:#6a6a63;white-space:nowrap;transform:translateX(-50%);unicode-bidi:plaintext}
[dir=rtl] .page .toc{left:auto;right:119.2pt}
`;

const cellsOf = s => [...s].map(ch => (ch === ' ' ? '&nbsp;' : esc(ch)));
const row = (cells, pitch) => cells.map(c => `<span style="width:${pt(pitch)}">${c}</span>`).join('');
// The facing page's heading is stored with every page; only the one centred here is set.
const onPage = h => h.dir === 'v' || (h.cx > 0 && h.cx < W);

function headingText(L, h, n) {
  const key = h.text.trim();
  if (key === BEUYS_KEY) return BEUYS.heading;
  if (key === 'PAUL BRINKMANN' || key === 'RESPECT' || key === 'MOTHER' || key === 'NATURE') return key;
  const t = L.headings[key];
  if (!t) throw new Error(`no heading for "${key}" (page ${n})`);
  return t;
}

// Latin and cyrillic headings keep the original letter spacing; arabic is joined script
// and is set as words.
function headingGeometry(L, lang, h, n) {
  const txt = headingText(L, h, n);
  const word = lang === 'ar' && h.text.trim() !== BEUYS_KEY && !/^[A-Z ]+$/.test(txt);
  const cells = cellsOf(txt);
  if (h.dir === 'v') return { txt, cells, pitch: h.pitch, v: true, word };
  if (word) {
    const width = txt.length * 9;
    return { txt, word, left: h.cx - width / 2, width, top: h.top - 1.2, cx: h.cx };
  }
  const chars = (h.chars || []).filter(c => c[0] !== ' ');
  const onThisPage = chars.length && chars.every(c => c[1] >= 0 && c[2] <= W);
  // The same letters as the original (german, names): every letter exactly where Paul set it.
  if (onThisPage && txt.replace(/ /g, '') === chars.map(c => c[0]).join('')) {
    const left = chars[0][1], right = chars[chars.length - 1][2];
    return { txt, exact: chars.map(c => [c[0], c[1], c[2]]), left, width: right - left, top: h.top - 1.2 };
  }
  // The justified block on the cover (ZUKUNFT, BAUEN): the first and last letter stand
  // where the original ones stood, the others evenly between, so the lines form one block.
  if (n === 1 && COVER_JUSTIFY[h.text.trim()] && chars.length > 1) {
    const a = (chars[0][1] + chars[0][2]) / 2, b = (chars[chars.length - 1][1] + chars[chars.length - 1][2]) / 2;
    const step = cells.length > 1 ? (b - a) / (cells.length - 1) : 0;
    const centres = cells.map((c, k) => a + k * step);
    return { txt, cells, centres, left: chars[0][1], width: chars[chars.length - 1][2] - chars[0][1], top: h.top - 1.2 };
  }
  let pitch = h.pitch;
  let width = pitch * cells.length;
  let left = h.cx - width / 2;
  // never wider than the original letter spacing, and always whole on one page
  if (width > W - 48) { pitch = (W - 48) / cells.length; width = pitch * cells.length; left = 24; }
  if (left < 24) left = 24;
  if (left + width > W - 24) left = W - 24 - width;
  return { txt, cells, pitch, left, width, top: h.top - 1.2 };
}

function heading(L, lang, h, n) {
  const g = headingGeometry(L, lang, h, n);
  if (g.word && g.v) return `<div class="hd word v" style="left:${pt((h.x0 + h.x1) / 2)};top:${pt(h.cy)}" aria-hidden="true">${esc(g.txt)}</div>`;
  if (g.word) return `<div class="hd word" style="left:${pt(g.cx)};top:${pt(g.top)}" aria-hidden="true">${esc(g.txt)}</div>`;
  if (g.exact) return `<div class="hd ex" style="left:0;top:${pt(g.top)}" aria-hidden="true">${g.exact.map(([c, a, b]) => `<span style="left:${pt(a - 3)};width:${pt(b - a + 6)}">${esc(c)}</span>`).join('')}</div>`;
  if (g.centres) return `<div class="hd ex" style="left:0;top:${pt(g.top)}" aria-hidden="true">${g.cells.map((c, k) => `<span style="left:${pt(g.centres[k] - 10)};width:20pt">${c}</span>`).join('')}</div>`;
  if (g.v) return `<div class="hd v" style="left:${pt((h.x0 + h.x1) / 2)};top:${pt(h.cy)};width:${pt(g.pitch * g.cells.length)}" aria-hidden="true">${row(g.cells, g.pitch)}</div>`;
  return `<div class="hd" style="left:${pt(g.left)};top:${pt(g.top)}" aria-hidden="true">${row(g.cells, g.pitch)}</div>`;
}

// ---- lay the text of one language into the original columns ---------------------------------
async function flow(page, L, lang, text) {
  const BIB_BOTTOM = 800;
  const jobs = Object.entries(SECTIONS).map(([k, pages]) => ({
    key: k, blocks: text[k],
    cols: pages.flatMap(n => byPage[n].columns.map(c => {
      let y = c.top - 1.5;
      const bottom = k === 'bibliography' ? BIB_BOTTOM : c.bottom + 1.5;
      // a heading that reaches into the top of a column pushes the column down
      for (const h of byPage[n].headings.filter(onPage)) {
        const g = headingGeometry(L, lang, h, n);
        if (g.v || g.top > y + 14 || g.top + 16 < y) continue;
        if (g.left < c.x1 && g.left + g.width > c.x0) y = Math.max(y, g.top + 26);
      }
      return { page: n, x: c.x0, y, w: c.x1 - c.x0 + 0.5, h: bottom - y };
    })),
  }));
  await page.setContent(`<!doctype html><html lang="${lang}" dir="${L.dir}"><head><meta charset="utf-8"><style>${pageCss}</style></head><body></body></html>`);
  const flowed = await page.evaluate(jobs => {
    const result = {};
    for (const job of jobs) {
      for (const size of [10, 9.6, 9.2, 8.8, 8.4, 8, 7.6]) {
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
        if (size === 7.6) throw new Error(`section "${job.key}" does not fit its pages`);
      }
    }
    return result;
  }, jobs);
  return { jobs, flowed };
}

// ---- the pages of one language -------------------------------------------------------------------
function buildPages(L, lang, jobs, flowed) {
  const contents = L.toc.map((label, k) => (label === null
    ? { label: BEUYS.quote, sub: L.beuys ? `Joseph Beuys · ${L.beuys}` : 'Joseph Beuys', start: CONTENT_STARTS[k] }
    : { label, start: CONTENT_STARTS[k] }));
  return ORDER.map((n, i) => {
    const P = byPage[n];
    const parts = [];
    for (const h of P.headings.filter(onPage)) {
      parts.push(heading(L, lang, h, n));
      if (h.text.trim() === BEUYS_KEY) {
        const g = headingGeometry(L, lang, h, n);
        const line = L.beuys ? `Joseph Beuys · ${esc(L.beuys)}` : 'Joseph Beuys';
        parts.push(`<span class="beuys" style="left:${pt(g.left + g.width / 2)};top:${pt(g.top + 24)}">${line}</span>`);
      }
    }
    for (const c of P.captions) {
      if (c.text === CAPTION_DE) parts.push(`<span class="cap" style="left:${pt(c.x0 + 3)};top:${pt((c.top + c.bottom) / 2)}">${esc(L.caption)}</span>`);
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
      parts.push(`<nav class="toc" aria-label="${esc(L.contents)}">${contents.map((t, k) => {
        const idx = newIndex(t.start);
        return `<a href="#p${idx + 1}" data-go="${idx}"><span>${k + 1}.</span><span>${esc(t.label)}${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</span><span>${idx + 1}</span></a>`;
      }).join('')}</nav>`);
    }
    const right = i % 2 === 0;
    if (P.folio) parts.push(right
      ? `<span class="folio" style="right:${pt(W - 559.3)};top:${pt(P.folio.top - 1)}">${i + 1}</span>`
      : `<span class="folio" style="left:${pt(36)};top:${pt(P.folio.top - 1)}">${i + 1}</span>`);
    return { n, i, parts };
  });
}

const renderPages = (pages, L, prefix, lazy) => pages.map(({ n, i, parts }) =>
  `<section class="page" id="p${i + 1}" aria-label="${esc(L.page)} ${i + 1} ${esc(L.of)} ${pages.length}"><img class="bg" src="${prefix}pages/p${String(n).padStart(2, '0')}.webp" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">${parts.join('')}</section>`).join('\n');

const FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23fff'/%3E%3Cpath d='M17 14h14c10 0 16 4 16 12 0 5-3 9-8 10 7 1 11 5 11 12 0 10-7 15-19 15H17V14zm10 9v10h4c4 0 6-2 6-5s-2-5-6-5h-4zm0 19v12h5c5 0 7-2 7-6 0-4-2-6-7-6h-5z' fill='%23111111'/%3E%3C/svg%3E";
const alternates = () => available.map(l => `<link rel="alternate" hreflang="${l}" href="https://brinkmannpaul.com/master-thesis/${l}/">`).join('\n');
const langNav = (current, base) => `<nav class="book-langs" aria-label="language">${available.map(l =>
  `<a href="${base}${l}/" hreflang="${l}" lang="${l}"${l === current ? ' aria-current="page"' : ''}>${l === 'ar' ? 'ع' : l === 'ru' ? 'ру' : l}</a>`).join('')}</nav>`;

function bookHtml(lang, L, meta, pages) {
  const sitePath = lang === 'en' ? '/' : `/${lang}/`;
  return `<!doctype html>
<html lang="${lang}" dir="${L.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(meta.title)} · ${esc(L.label)} · paul brinkmann, m.sc.</title>
<meta name="description" content="${esc(L.desc)}">
<link rel="canonical" href="https://brinkmannpaul.com/master-thesis/${lang}/">
${alternates()}
<meta property="og:type" content="book">
<meta property="og:site_name" content="paul brinkmann">
<meta property="og:url" content="https://brinkmannpaul.com/master-thesis/${lang}/">
<meta property="og:title" content="${esc(meta.title)} · ${esc(L.label)}">
<meta property="og:description" content="${esc(L.desc)}">
<meta property="og:image" content="https://brinkmannpaul.com/assets/og-image.jpg">
<link rel="icon" type="image/svg+xml" href="${FAVICON}">
<link rel="stylesheet" href="../book.css?v=7">
<style>${pageCss}</style>
</head>
<body>
<a class="skip-link" href="#book">${esc(L.skip)}</a>
<header class="book-head">
  <a href="${sitePath}#master-thesis">paul brinkmann, m.sc.</a>
  ${langNav(lang, '../')}
  <a href="${pdfUrl(lang)}" target="_blank" rel="noopener">${esc(L.download)}</a>
</header>
<main class="book" id="book" tabindex="-1" aria-label="${esc(meta.title)}, ${esc(L.label)}, ${pages.length}" dir="ltr">
<div class="stage"><div class="spread" lang="${lang}">
${renderPages(pages, L, '../', true).replace(/<section class="page"/g, `<section dir="${L.dir}" class="page"`)}
</div></div>
</main>
<nav class="book-controls" aria-label="${esc(L.contents)}" dir="ltr" hidden>
  <button class="turn prev" type="button" aria-label="${esc(L.prev)}">←</button>
  <span class="count" aria-live="polite"></span>
  <button class="turn next" type="button" aria-label="${esc(L.next)}">→</button>
</nav>
<noscript><p class="book-note">${esc(L.noscript)} <a href="${pdfUrl(lang)}">pdf</a></p></noscript>
<script src="../book.js?v=4" defer></script>
</body>
</html>
`;
}

// The first thing a reader sees: the six languages, then the book in the chosen one.
function chooserHtml() {
  const items = available.map(l => {
    const L = LANGS[l];
    return `<li lang="${l}" dir="ltr" data-lang="${l}"><a class="pick" href="${l}/"><span class="name" dir="${L.dir}">${esc(L.name)}${L.note ? `<small>${esc(L.note)}</small>` : ''}</span><span class="what" dir="${L.dir}">${esc(L.read)}</span></a><a class="pdf" href="${pdfUrl(l)}" target="_blank" rel="noopener">${esc(L.pdf)}</a></li>`;
  }).join('\n    ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>master thesis · paul brinkmann, m.sc.</title>
<meta name="description" content="${esc(LANGS.en.desc)}">
<link rel="canonical" href="https://brinkmannpaul.com/master-thesis/">
${alternates()}
<link rel="icon" type="image/svg+xml" href="${FAVICON}">
<link rel="stylesheet" href="book.css?v=7">
</head>
<body class="chooser">
<header class="book-head">
  <a href="/#master-thesis">paul brinkmann, m.sc.</a>
  <span>master thesis</span>
</header>
<main class="choose">
  <img class="choose-cover" src="pages/p01.webp" alt="" width="1241" height="1754">
  <div class="choose-list">
    <p class="choose-k">${available.map(l => esc(LANGS[l].choose)).join(' · ')}</p>
    <ul>
    ${items}
    </ul>
  </div>
</main>
<script>
// German, the original, always comes first; the reader's own language is marked
(() => {
  const list = document.querySelector('.choose-list ul');
  // (no backslashes here: this script sits in a template string)
  let from = null;
  try {
    const u = new URL(document.referrer);
    if (u.hostname.endsWith('brinkmannpaul.com')) {
      const seg = u.pathname.split('/')[1];
      from = ['de', 'fr', 'es', 'ar', 'ru'].includes(seg) ? seg : 'en';
    }
  } catch (e) { from = null; }
  const langs = [from].concat((navigator.languages || [navigator.language || '']).map(l => String(l).slice(0, 2)));
  const own = langs.find(l => l && list.querySelector('[data-lang="' + l + '"]'));
  if (!own) return;
  const li = list.querySelector('[data-lang="' + own + '"]');
  li.classList.add('own');
})();
</script>
</body>
</html>
`;
}

// ---- build ---------------------------------------------------------------------------------------
const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://book.local/**', route => route.fulfill({ path: path.join(root, 'dist', decodeURIComponent(new URL(route.request().url()).pathname)) }));
const report = [];
for (const lang of wanted) {
  const L = LANGS[lang];
  if (!L) throw new Error(`unknown language ${lang}`);
  const { meta, text } = readText(lang);
  const { jobs, flowed } = await flow(page, L, lang, text);
  const pages = buildPages(L, lang, jobs, flowed);
  // pdf: the same pages, images served from dist/
  await page.goto('http://book.local/master-thesis/book.css');
  await page.setContent(`<!doctype html><html lang="${lang}" dir="${L.dir}"><head><meta charset="utf-8"><title>${esc(meta.title)} · ${esc(meta.author)}</title>
<style>@page{size:${W}pt ${H}pt;margin:0}html,body{margin:0}${pageCss}.page{page-break-after:always}</style></head><body>${renderPages(pages, L, '/master-thesis/', false)}</body></html>`, { waitUntil: 'load' });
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
  const pdfPath = path.join(root, 'dist', pdfUrl(lang));
  await page.pdf({ path: pdfPath, width: '210mm', height: '297mm', printBackground: true, preferCSSPageSize: true, tagged: true });
  fs.mkdirSync(path.join(bookDir, lang), { recursive: true });
  fs.writeFileSync(path.join(bookDir, lang, 'index.html'), bookHtml(lang, L, meta, pages));
  const smaller = Object.entries(flowed).filter(([, f]) => f.size < 10).map(([k, f]) => `${k} ${f.size}pt`);
  report.push(`${lang}: ${pages.length} pages · pdf ${Math.round(fs.statSync(pdfPath).size / 1024)} KB${smaller.length ? ' · smaller: ' + smaller.join(', ') : ''}`);
}
await browser.close();
fs.writeFileSync(path.join(bookDir, 'index.html'), chooserHtml());
console.log(report.join('\n'));
