#!/usr/bin/env node
// Builds the master thesis as a book you can leaf through, and the same pages as a pdf.
//
//   node scripts/build_thesis.mjs
//
// Source: thesis/master-thesis-en.md (english edition, revised).
// Output: dist/master-thesis/index.html (pages pre-rendered, book.js turns them)
//         dist/assets/docs/paul-brinkmann-master-thesis-en.pdf (A5, the same pages)
//
// The pages are A5 (148 × 210 mm) and are broken in Chromium at build time, so the
// screen and the pdf show exactly the same page breaks. Needs Playwright with
// Chromium on the machine that builds; the site itself stays plain html, css and js.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const src = fs.readFileSync(path.join(root, 'thesis/master-thesis-en.md'), 'utf8');
const outDir = path.join(root, 'dist/master-thesis');
const pdfPath = path.join(root, 'dist/assets/docs/paul-brinkmann-master-thesis-en.pdf');
const PDF_URL = '/assets/docs/paul-brinkmann-master-thesis-en.pdf';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/\[(\d+)\]/g, '<sup>$1</sup>')
  .replace(/(https?:\/\/[^\s)]+)/g, '<a href="$1" rel="noreferrer">$1</a>');

// ---- parse --------------------------------------------------------------------
const [, front, body] = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
const meta = Object.fromEntries(front.split('\n').map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
const chapters = [];
for (const raw of body.split('\n\n').map(b => b.trim()).filter(Boolean)) {
  if (raw.startsWith('# ')) { chapters.push({ title: raw.slice(2), blocks: [] }); continue; }
  const ch = chapters.at(-1);
  if (raw.startsWith('## ')) ch.blocks.push({ t: 'h3', html: esc(raw.slice(3)) });
  else if (raw.startsWith('> ')) ch.blocks.push({ t: 'quote', html: inline(raw.slice(2)) });
  else if (/^\[\d+\] /.test(raw)) raw.split('\n').forEach(l => ch.blocks.push({ t: 'ref', html: inline(l).replace(/^<sup>(\d+)<\/sup>/, '<span class="ref-no">$1</span>') }));
  else if (/^\d+\. /.test(raw)) ch.blocks.push({ t: 'li', n: raw.match(/^(\d+)\./)[1], html: inline(raw.replace(/^\d+\. /, '')) });
  else ch.blocks.push({ t: 'p', html: inline(raw) });
}
const numbered = chapters.map((c, i) => ({ ...c, no: c.title === 'bibliography' ? '' : String(i + 1) }));

// ---- page css (shared by screen and print) --------------------------------------
const pageCss = `
.page{position:relative;width:148mm;height:210mm;background:#fff;color:#101010;overflow:hidden;
  font-family:Arial,Helvetica,sans-serif;font-size:9.6pt;line-height:1.62;box-sizing:border-box;padding:19mm 16mm 21mm}
.page-body{height:100%;overflow:hidden}
.page p{margin:0 0 3.2mm;hyphens:auto;-webkit-hyphens:auto;text-align:left}
.page p.cont{text-indent:0}
.page sup{font-size:.68em;line-height:0;vertical-align:.5em;margin-left:.06em;color:#6a6a63}
.page a{color:inherit;text-decoration:underline;text-underline-offset:2px;word-break:break-all}
.page .run{position:absolute;top:9mm;left:16mm;right:16mm;display:flex;justify-content:space-between;
  font-size:6.4pt;letter-spacing:.3em;color:#6a6a63;border-bottom:.3mm solid #101010;padding-bottom:2.2mm}
.page .folio{position:absolute;bottom:9mm;left:16mm;right:16mm;font-size:7pt;letter-spacing:.2em;color:#6a6a63;text-align:right}
.page.even .folio{text-align:left}
.page h3{font-weight:400;font-size:7pt;letter-spacing:.32em;color:#6a6a63;margin:6mm 0 3mm;padding-top:2.4mm;border-top:.2mm solid #cfcfca}
.page .page-body>h3:first-child{margin-top:0}
.page .li{display:grid;grid-template-columns:6mm 1fr;margin:0 0 2.6mm}
.page .li b{font-weight:400;color:#6a6a63}
.page blockquote{margin:0 0 7mm;font-size:12.5pt;line-height:1.45}
.page .ref{display:grid;grid-template-columns:7mm 1fr;font-size:8.2pt;line-height:1.5;margin:0 0 2.4mm}
.page .ref-no{color:#6a6a63}
.page .opener{height:64mm;display:flex;flex-direction:column;justify-content:flex-end;border-bottom:.5mm solid #101010;margin-bottom:8mm;padding-bottom:5mm}
.page .opener .no{font-size:7pt;letter-spacing:.32em;color:#6a6a63}
.page .opener h2{font-weight:400;font-size:21pt;line-height:1.12;margin:3mm 0 0;letter-spacing:-.005em}
.page.cover,.page.back{padding:0;border-top:1.2mm solid #101010}
.cover-in{position:absolute;inset:22mm 16mm 18mm;display:flex;flex-direction:column}
.cover .k{font-size:6.6pt;letter-spacing:.34em;color:#6a6a63}
.cover h1{font-weight:400;font-size:33pt;line-height:1.02;margin:16mm 0 0;letter-spacing:-.01em}
.cover .sub{font-size:10.5pt;line-height:1.5;color:#6a6a63;margin-top:8mm;max-width:95mm}
.cover .rule{height:.5mm;background:#101010;margin-top:auto}
.cover .by{display:flex;justify-content:space-between;font-size:6.6pt;letter-spacing:.34em;margin-top:3.5mm}
.title-page .t{margin-top:56mm}
.title-page .t p{margin:0 0 2.2mm}
.title-page .t .big{font-size:14pt;line-height:1.3;margin-bottom:8mm}
.title-page .m{color:#6a6a63;font-size:8.2pt}
.toc-row{display:grid;grid-template-columns:8mm 1fr auto;gap:2mm;padding:2.6mm 0;border-bottom:.2mm solid #cfcfca;font-size:9.6pt}
.toc-row span:first-child,.toc-row span:last-child{color:#6a6a63}
.back .cover-in{justify-content:flex-end}
.back p{font-size:10.5pt;line-height:1.55;margin:0 0 5mm;max-width:100mm}
`;

// ---- paginate in chromium ----------------------------------------------------------
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${pageCss}</style></head><body></body></html>`);

const laid = await page.evaluate((chapters) => {
  const out = [];
  const make = (cls = '') => {
    const p = document.createElement('section'); p.className = 'page ' + cls;
    const b = document.createElement('div'); b.className = 'page-body'; p.append(b);
    document.body.append(p); return { p, b };
  };
  const fits = b => b.scrollHeight <= b.clientHeight + 0.5;
  const node = blk => {
    let e;
    if (blk.t === 'h3') { e = document.createElement('h3'); e.innerHTML = blk.html; }
    else if (blk.t === 'quote') { e = document.createElement('blockquote'); e.innerHTML = blk.html; }
    else if (blk.t === 'ref') { e = document.createElement('div'); e.className = 'ref'; e.innerHTML = blk.html.replace(/^(<span class="ref-no">\d+<\/span>)/, '$1<span>') + '</span>'; }
    else if (blk.t === 'li') { e = document.createElement('div'); e.className = 'li'; e.innerHTML = `<b>${blk.n}.</b><span>${blk.html}</span>`; }
    else { e = document.createElement('p'); e.innerHTML = blk.html; if (blk.cont) e.className = 'cont'; }
    return e;
  };
  // Splits a paragraph at a word boundary so that the head fills the current page.
  const split = (b, blk) => {
    const words = blk.html.split(' ');
    let lo = 1, hi = words.length - 1, best = 0;
    const e = document.createElement('p'); b.append(e);
    while (lo <= hi) {
      const mid = (lo + hi) >> 1; e.innerHTML = words.slice(0, mid).join(' ');
      if (fits(b)) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    e.remove();
    // never leave fewer than six words alone at the top of the next page
    if (best > words.length - 6) best = words.length - 6;
    return best >= 8 ? [words.slice(0, best).join(' '), words.slice(best).join(' ')] : null;
  };
  for (const ch of chapters) {
    // Chapters open on a right-hand page; page 1 (the cover) is a right-hand page too.
    let cur = make('chapter');
    const op = document.createElement('div'); op.className = 'opener';
    op.innerHTML = `<span class="no">${ch.no ? 'chapter ' + ch.no : '&nbsp;'}</span><h2>${ch.title}</h2>`;
    cur.b.append(op);
    const pages = [cur];
    const blocks = ch.blocks.slice();
    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      const e = node(blk); cur.b.append(e);
      if (blk.t === 'h3') {
        // keep a heading with at least three lines of what follows
        const probe = document.createElement('p'); probe.innerHTML = 'x<br>x<br>x'; cur.b.append(probe);
        const ok = fits(cur.b); probe.remove();
        if (!ok) { e.remove(); cur = make(); pages.push(cur); cur.b.append(e); }
        continue;
      }
      if (fits(cur.b)) continue;
      e.remove();
      const parts = blk.t === 'p' ? split(cur.b, blk) : null;
      if (parts) {
        const head = document.createElement('p'); head.innerHTML = parts[0]; cur.b.append(head);
        blocks.splice(i + 1, 0, { t: 'p', html: parts[1], cont: true });
      } else {
        // a lone heading may not end a page
        const last = cur.b.lastElementChild;
        cur = make(); pages.push(cur);
        if (last && last.tagName === 'H3') cur.b.append(last);
        const again = node(blk); if (blk.cont) again.classList.add('cont'); cur.b.append(again);
        if (!fits(cur.b) && blk.t === 'p') {
          again.remove();
          const p2 = split(cur.b, blk);
          if (p2) { const h = document.createElement('p'); h.innerHTML = p2[0]; cur.b.append(h); blocks.splice(i + 1, 0, { t: 'p', html: p2[1], cont: true }); }
          else cur.b.append(again);
        }
      }
    }
    out.push({ title: ch.title, no: ch.no, pages: pages.map(x => x.b.innerHTML) });
    pages.forEach(x => x.p.remove());
  }
  return out;
}, numbered);

// ---- assemble: cover, title page, contents, chapters (each on a right-hand page), back
const pages = [];
const push = (cls, inner, run = '') => pages.push({ cls, inner, run });
push('cover', `<div class="cover-in"><span class="k">master thesis · university of stuttgart</span>
<h1>${esc(meta.title)}</h1><p class="sub">${esc(meta.subtitle)}</p>
<div class="rule"></div><div class="by"><span>${esc(meta.author)}, m.sc.</span><span>english edition</span></div></div>`);
push('title-page', `<div class="page-body"><div class="t"><p class="big">${esc(meta.title)}</p>
<p>${esc(meta.author)}</p><p class="m">${esc(meta.degree)}</p><p class="m">${esc(meta.edition)}</p></div></div>`);
const tocAt = pages.length;
push('toc', '');
const starts = [];
for (const ch of laid) {
  if (pages.length % 2 === 1) push('blank', '<div class="page-body"></div>');
  starts.push(pages.length);
  ch.pages.forEach((html, i) => push(i === 0 ? 'chapter' : 'text', `<div class="page-body">${html}</div>`, i === 0 ? '' : ch.title));
}
if (pages.length % 2 === 1) push('blank', '<div class="page-body"></div>');
push('back', `<div class="cover-in"><p>architecture does not begin with joining two bricks. it begins with the decision whether, and how much, we need to build at all.</p>
<div class="rule" style="height:.5mm;background:#101010;margin-top:4mm"></div><div class="by" style="display:flex;justify-content:space-between;font-size:6.6pt;letter-spacing:.34em;margin-top:3.5mm"><span>brinkmannpaul.com</span><span>${esc(meta.author)}</span></div></div>`);
pages[tocAt].inner = `<div class="page-body"><div class="opener"><span class="no">&nbsp;</span><h2>contents</h2></div>${
  laid.map((c, i) => `<a class="toc-row" href="#p${starts[i] + 1}" data-go="${starts[i]}"><span>${c.no}</span><span>${esc(c.title)}</span><span>${starts[i] + 1}</span></a>`).join('')}</div>`;

const pageHtml = pages.map((p, i) => {
  const n = i + 1;
  const side = i % 2 === 0 ? 'odd' : 'even';
  const folio = ['cover', 'back', 'blank'].includes(p.cls) || i < tocAt ? '' : `<span class="folio">${n}</span>`;
  const run = p.run ? `<div class="run"><span>${esc(p.run)}</span><span>${esc(meta.title)}</span></div>` : '';
  return `<section class="page ${p.cls} ${side}" id="p${n}" aria-label="page ${n} of ${pages.length}">${run}${p.inner}${folio}</section>`;
}).join('\n');

// ---- pdf ----------------------------------------------------------------------------
await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(meta.title)} · ${esc(meta.author)}</title>
<style>@page{size:148mm 210mm;margin:0}html,body{margin:0}${pageCss}.page{page-break-after:always}.toc-row{color:inherit;text-decoration:none}</style></head><body>${pageHtml}</body></html>`);
await page.pdf({ path: pdfPath, width: '148mm', height: '210mm', printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
await browser.close();

// ---- site page -----------------------------------------------------------------------
fs.mkdirSync(outDir, { recursive: true });
const desc = 'The master thesis of paul brinkmann, m.sc., university of stuttgart: how much space does a person need, and how should we build in the future? Read it as a book or download the pdf.';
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
<link rel="stylesheet" href="book.css?v=1">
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
${pageHtml}
</div></div>
</main>
<nav class="book-controls" aria-label="pages" hidden>
  <button class="turn prev" type="button" aria-label="previous page">←</button>
  <span class="count" aria-live="polite"></span>
  <button class="turn next" type="button" aria-label="next page">→</button>
</nav>
<noscript><p class="book-note">scroll to read every page, or <a href="${PDF_URL}">download the pdf</a>.</p></noscript>
<script src="book.js?v=1" defer></script>
</body>
</html>
`);
console.log(`master thesis: ${pages.length} pages · ${path.relative(root, pdfPath)} ${Math.round(fs.statSync(pdfPath).size / 1024)} KB`);
