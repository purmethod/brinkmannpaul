import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const code = fs.readFileSync(path.join(root, 'dist/app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const notFound = fs.readFileSync(path.join(root, 'dist/404.html'), 'utf8');

function element(extra = {}) {
  const classes = new Set(), attrs = new Map(), events = new Map();
  return {
    attrs, events, inert: false, tabIndex: -1,
    classList: { add: (...x) => x.forEach(v => classes.add(v)), remove: (...x) => x.forEach(v => classes.delete(v)), contains: x => classes.has(x) },
    setAttribute: (k, v) => attrs.set(k, v), removeAttribute: k => attrs.delete(k),
    addEventListener: (k, cb) => events.set(k, cb),
    focus() { this.focused = true; },
    ...extra,
  };
}

function video(options) {
  const source = element();
  const v = element({
    readyState: 0, playbackRate: 1, paused: true, plays: 0, source,
    querySelector: sel => (sel === 'source' ? source : null),
    canPlayType: () => (options.noH264 ? '' : 'probably'),
    pause() { this.paused = true; },
    play() {
      this.plays += 1;
      if (options.rejectPlay) return Promise.reject(new Error('blocked'));
      this.paused = false;
      return Promise.resolve();
    },
  });
  if (options.ready) v.readyState = 4;
  return v;
}

function boot(options = {}) {
  const gate = element(), animation = video(options), page = element(), main = element(), skip = element(), body = element();
  const portrait = element({ complete: !!options.portrait, naturalWidth: options.portrait ? 709 : 0 });
  const elems = { '#intro-gate': gate, '#intro-animation': animation, '#site-page': page, '#main-content': main, '.skip-link': skip, '.intro-portrait': portrait };
  const events = new Map(), timers = new Map();
  let nextTimer = 0;
  const motion = { matches: !!options.reduced, [options.legacy ? 'addListener' : 'addEventListener']: (...args) => { motion.listener = args.at(-1); } };
  const document = { body, activeElement: gate, hidden: false, addEventListener() {}, querySelector: sel => (options.missing === sel ? null : elems[sel]), querySelectorAll: () => [] };
  const window = {
    matchMedia: () => motion, location: { hash: options.hash || '' },
    ...(options.switched ? { sessionStorage: { getItem: key => (key === 'bs-language-switch' ? '{}' : null) } } : {}),
    addEventListener: (k, cb) => events.set(k, cb), removeEventListener: k => events.delete(k),
    setTimeout: (cb, ms) => { nextTimer += 1; timers.set(nextTimer, { cb, ms }); return nextTimer; },
    clearTimeout: id => timers.delete(id),
  };
  vm.runInNewContext(code, { window, document });
  const runTimers = ms => [...timers.entries()].filter(([, t]) => t.ms === ms).forEach(([id, t]) => { timers.delete(id); t.cb(); });
  return { gate, animation, portrait, page, main, skip, body, motion, events, timers, runTimers };
}

const flush = () => new Promise(resolve => setImmediate(resolve));
const released = s => {
  assert.equal(s.page.inert, false);
  assert.equal(s.page.attrs.has('aria-hidden'), false);
  assert.equal(s.body.classList.contains('intro-locked'), false);
  assert.equal(s.gate.tabIndex, -1);
  // pagehide and pageshow stay: they pause and resume the clip for the whole visit.
  assert.deepEqual([...s.events.keys()].filter(k => k !== 'pagehide' && k !== 'pageshow'), []);
};
const still = s => s.gate.classList.contains('is-complete');

// Gate locks the page and every exit releases it.
let s = boot();
assert.equal(s.page.inert, true);
assert.equal(still(s), false);
s.gate.events.get('click')(); released(s); assert.ok(s.main.focused);
s.gate.events.get('click')(); released(s);
s.runTimers(600); assert.ok(s.animation.paused, 'video pauses after leaving the gate');
s = boot(); s.skip.events.get('click')(); released(s);
for (const key of ['Enter', ' ', 'Escape', 'ArrowDown', 'PageDown']) {
  s = boot(); let prevented = false;
  s.events.get('keydown')({ key, preventDefault() { prevented = true; } });
  released(s); assert.ok(prevented); assert.ok(s.main.focused);
}
s = boot(); s.events.get('keydown')({ key: 'Tab' }); assert.equal(s.page.inert, true);
s.events.get('wheel')({ ctrlKey: true, deltaY: 10 }); assert.equal(s.page.inert, true);
s.events.get('wheel')({ deltaY: 10, preventDefault() {} }); released(s);
s = boot(); s.events.get('touchstart')({ touches: [{ clientY: 100 }] });
s.events.get('touchmove')({ touches: [{ clientY: 105 }] }); assert.equal(s.page.inert, true);
s.events.get('touchmove')({ touches: [{ clientY: 130 }], cancelable: true, preventDefault() {} }); released(s);

// Playback paths: the signature is written once the portrait is there.
s = boot(); assert.equal(s.animation.plays, 0, 'the signature waits for the portrait');
s.portrait.events.get('load')(); assert.equal(s.animation.plays, 1); assert.equal(s.animation.playbackRate, 1.25);
assert.equal([...s.timers.values()].filter(t => t.ms === 10000).length, 1, 'load fallback stays until the clip really plays');
s.animation.events.get('playing')();
assert.equal([...s.timers.values()].filter(t => t.ms === 10000).length, 0, 'load fallback cleared once playing');
s = boot({ portrait: true }); assert.equal(s.animation.plays, 1, 'a portrait already shown starts the signature at once');
assert.equal(s.animation.playbackRate, 1.25);
assert.ok(!html.includes('id="intro-animation" autoplay'), 'the browser never starts the signature before the portrait');
s = boot(); s.portrait.events.get('error')(); assert.equal(s.animation.plays, 1, 'a missing portrait does not hold the signature back');
s = boot({ rejectPlay: true, portrait: true }); await flush(); assert.ok(still(s), 'blocked playback (low power mode) shows the still');
s = boot(); s.animation.source.events.get('error')(); assert.ok(still(s), '<source> failure shows the still');
s = boot(); s.animation.events.get('error')(); assert.ok(still(s));
s = boot(); s.animation.events.get('ended')(); assert.ok(still(s));
s = boot({ noH264: true }); assert.ok(still(s), 'no H.264 support shows the still at once');
s = boot(); s.runTimers(10000); assert.ok(still(s)); s.portrait.events.get('load')(); assert.equal(s.animation.plays, 0, 'no late playback behind the still');
s.gate.events.get('click')(); released(s);
s = boot(); s.gate.events.get('click')(); s.portrait.events.get('load')(); assert.equal(s.animation.plays, 0, 'no playback behind a gate already left');

// Reduced motion, legacy API, direct anchors, missing markup.
s = boot({ reduced: true }); assert.ok(still(s)); assert.equal(s.animation.plays, 0); s.gate.events.get('click')(); released(s);
s = boot({ legacy: true }); s.motion.listener({ matches: true }); assert.ok(still(s));
s = boot({ hash: '#main-content' }); released(s); assert.ok(s.animation.paused);
s = boot({ switched: true }); released(s); assert.ok(s.animation.paused, 'a language switch skips the intro');
s = boot({ missing: '#intro-animation' }); released(s);

// Content: every project row opens and has copy; every product has an action.
// The wheel and reader are built from these rows, so their ids are deep links.
const list = html.slice(html.indexOf('<div class="project-list">'), html.indexOf('\n        </section>'));
const items = [...list.matchAll(/<details class="project-item" id="([a-z0-9-]+)">([\s\S]*?)(?=<details class="project-item"|$)/g)];
assert.ok(!/class="project-item brand-row"/.test(list), 'no static, unclickable project rows');
assert.equal(items.length, 15, 'fifteen projects, each with an id');
assert.equal(new Set(items.map(item => item[1])).size, 15, 'project ids are unique');
for (const [, id, item] of items) {
  const story = item.slice(item.indexOf('class="item-story"'));
  assert.ok(/<p[ >]/.test(story), `${id} has copy`);
  // art and about paul are text only: about paul lost its cv links on paul's request (1 december).
  if (id !== 'art' && id !== 'cv') assert.ok(/<a [^>]*href="(mailto:|https:|weekends\/|skyn\/|rye\/|cyclemax\/|cutcake\/|compaz\/|research\/|\/pure\/|\/pact"|\/assets\/docs\/|\/master-thesis\/)/.test(story), `${id} has a call to action`);
}
assert.ok(!html.includes('souralf<'), 'link label uses the âlf name');
assert.ok(html.includes('<noscript>'));

// Picker wheel and brain dive: valid script, its drawings exist and stay small.
// The deep-zoom drawings (neuro-*) are fetched only when the dive nears them and
// are drawn up to ~4x, so they may be larger; everything else keeps the 300 KB rule.
const wheel = fs.readFileSync(path.join(root, 'dist/brain-scroll.js'), 'utf8');
new vm.Script(wheel, { filename: 'brain-scroll.js' });
assert.ok(html.includes('brain-scroll.js'), 'page loads the wheel');
assert.ok(wheel.includes("matchMedia('(prefers-reduced-motion: reduce)')"), 'wheel respects reduced motion');
for (const [, local] of wheel.matchAll(/'\/?(assets\/[^']+)'/g)) {
  const file = path.join(root, 'dist', local);
  const limit = /^assets\/neuro-/.test(local) ? 700 : 300;
  assert.ok(fs.existsSync(file), `Missing ${local}`);
  assert.ok(fs.statSync(file).size < limit * 1024, `${local} exceeds ${limit} KB`);
}
assert.ok(/depth > level\.handover - [\d.]+ && depth < level\.until \+ [\d.]+\) load\(level\)/.test(wheel), 'deep-zoom drawings load on demand, turning either way');
assert.ok(/function stay\(passed, handover, depth, next\)/.test(wheel), 'a drawing whose successor has not arrived gives way to paper instead of growing into grey or black');
for (const [, local] of wheel.matchAll(/'\/(assets\/neuro-[a-z]+\.webp)'/g)) {
  assert.ok(fs.readFileSync(path.join(root, 'dist', local)).includes('brinkmannpaul: edges baked'), `${local} has its edges baked (scripts/bake_dive_edges.py)`);
}
assert.ok(!wheel.includes('function soften'), 'drawings are not softened in the browser, which stalled the dive');
assert.ok(wheel.includes('context.fillRect(0, 0, backingWidth, backingHeight);'), 'a resized canvas is painted paper at once, never left black');
assert.ok(wheel.includes('dive.draw(depthAt(eased) + drift);'), 'a resize redraws the dive in the same frame');
assert.ok(!/function galaxies|depthField/.test(wheel), 'the universe is the drawings alone: no drawn galaxies or point field (Paul, 10 october)');
assert.ok(wheel.includes("make('button', 'bs-head-close'"), 'an open project can be closed where the + was');
assert.ok(wheel.includes('bs-language-switch'), 'a language switch keeps the wheel and skips the intro');

// Six languages: English at the root, the others one folder down, all built
// from the English page by scripts/i18n.py with the same projects and links.
const LANGS = ['de', 'fr', 'es', 'ar', 'ru'];
const pages = [['dist', html], ['dist', notFound]];
const ids = page => [...page.matchAll(/<details class="project-item" id="([a-z0-9-]+)">/g)].map(m => m[1]).join();
const links = page => [...page.matchAll(/href="(mailto:[^"]+|https:\/\/www\.instagram[^"]+)"/g)].map(m => m[1]).join();
for (const lang of ['en', ...LANGS]) assert.ok(html.includes(`hreflang="${lang}" href="https://brinkmannpaul.com/${lang === 'en' ? '' : lang + '/'}"`), `alternate link for ${lang}`);
assert.ok(html.includes('aria-current="page">en</a>'), 'english marked in the selector');
assert.ok(!html.includes('>contact</a>'), 'the language selector replaces contact');
for (const [code, label] of [['en', 'en'], ['de', 'de'], ['fr', 'fr'], ['es', 'es'], ['ar', 'ع'], ['ru', 'ру']]) assert.ok(new RegExp(`hreflang="${code}" lang="${code}" aria-label="[^"]+"[^>]*>${label}</a>`).test(html), `${code} shown in its own script`);
// Footer: e-mail, whatsapp business and instagram as icons on the left, languages on the right.
for (const [name, page] of [['index', html], ['404', notFound]]) {
  const contact = page.slice(page.indexOf('<nav class="contact-links"'), page.indexOf('</footer>'));
  const targets = [...contact.matchAll(/<a href="([^"]+)"[^>]*aria-label="([^"]+)"><svg /g)].map(m => m[2] + ' ' + m[1].split(/[/:?]/).filter(Boolean)[1]);
  assert.deepEqual(targets, ['e-mail brinkmannbuild@gmail.com', 'whatsapp wa.me', 'instagram www.instagram.com'], `${name}: contact icons in order`);
  assert.ok(contact.includes('href="https://wa.me/491756257788"'), `${name}: whatsapp business number`);
  assert.ok(!/491788884486|tel:/.test(page), `${name}: no private number, no tel: link`);
  const footer = page.slice(page.indexOf('<footer'));
  assert.ok(footer.indexOf('contact-links') < footer.indexOf('footer-langs'), `${name}: contact first, languages second`);
  assert.ok(!/<footer[^>]*>\s*<p>/.test(page), `${name}: no repeated name in the footer`);
}
for (const lang of LANGS) {
  const file = path.join(root, 'dist', lang, 'index.html');
  assert.ok(fs.existsSync(file), `dist/${lang}/index.html exists (run python3 scripts/i18n.py build)`);
  const page = fs.readFileSync(file, 'utf8');
  assert.ok(page.includes(`<html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}>`), `${lang} page language`);
  assert.ok(page.includes(`<link rel="canonical" href="https://brinkmannpaul.com/${lang}/" />`), `${lang} canonical`);
  assert.ok(new RegExp(`hreflang="${lang}" lang="${lang}"[^>]*aria-current="page"`).test(page), `${lang} marked in the selector`);
  assert.equal(page.match(/aria-current="page"/g).length, 1, `${lang}: one language marked`);
  assert.equal(ids(page), ids(html), `${lang} has the same projects in the same order`);
  assert.equal(links(page), links(html), `${lang} keeps every order link`);
  assert.ok(!/(src|href|srcset)="(?![a-z]+:|\/|#)/.test(page), `${lang} addresses local files from the site root`);
  pages.push(['dist', page]);
}

// The weekends booking page: in every language, linked from the wim hof row,
// with price, safety notes before any request and links that stay in the language.
const weekends = fs.readFileSync(path.join(root, 'dist/weekends/index.html'), 'utf8');
assert.ok(html.includes('<a class="row-cta" href="weekends/#book">book a session</a>'), 'the wim hof row books a session, choosing on the booking page');
{
  const session = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'shop.json'), 'utf8')).products.session;
  assert.ok(session && session.amount === 10000 && session.shipping === false && session.max_quantity === 1 && session.path === 'weekends', 'shop.json: the breathing session, 100 €, one at a time, thanks under weekends/');
}
assert.ok(/name="offer" value="session"[\s\S]*name="offer" value="weekend"/.test(weekends), 'weekends: the booking starts with the choice, breathing session or weekend');
assert.ok(weekends.includes('data-product="session"') && weekends.includes('data-agree="agree-session"') && weekends.includes('data-soon="soon-session"'), 'weekends: the breathing session is paid on the page, after the safety notes');
assert.ok(weekends.indexOf('<h2>safety</h2>') < weekends.indexOf('id="session"') && weekends.indexOf('<h2>safety</h2>') < weekends.indexOf('id="weekend"'), 'weekends: the safety notes come before both offers');
assert.ok(weekends.includes('1490 € per person'), 'weekends: price shown');
assert.ok(weekends.includes('data-product="weekend"') && weekends.includes('src="/order.js'), 'weekends: booked and paid on the page through the embedded stripe checkout');
assert.ok(weekends.includes('data-agree="agree"') && weekends.indexOf('<h2>safety</h2>') < weekends.indexOf('class="pay"'), 'weekends: paying waits for the safety notes, which come first');
assert.ok(!weekends.includes('class="request"'), 'weekends: no booking by request any more');
for (const d of ['2026-11-12', '2026-11-19', '2026-11-26', '2026-12-03', '2026-12-10']) assert.ok(weekends.includes(`name="date" value="${d}"`) && weekends.includes(`data-left="${d}"`), `weekends: ${d} can be chosen, with its places left`);
assert.ok(fs.existsSync(path.join(root, 'dist', 'weekends', 'thanks', 'index.html')), 'weekends: thank-you page');
pages.push(['dist', weekends]);
for (const lang of LANGS) {
  const file = path.join(root, 'dist', lang, 'weekends', 'index.html');
  assert.ok(fs.existsSync(file), `dist/${lang}/weekends/index.html exists (run python3 scripts/i18n.py build)`);
  const page = fs.readFileSync(file, 'utf8');
  assert.ok(page.includes(`<link rel="canonical" href="https://brinkmannpaul.com/${lang}/weekends/" />`), `${lang} weekends canonical`);
  assert.ok(new RegExp(`href="/${lang}/weekends/" hreflang="${lang}"[^>]*aria-current="page"`).test(page), `${lang} weekends marked in the selector`);
  assert.ok(page.includes(`href="/${lang}/#wim-hof-weekends"`), `${lang} weekends closes back to its own language`);
  assert.ok(fs.readFileSync(path.join(root, 'dist', lang, 'index.html'), 'utf8').includes(`href="/${lang}/weekends/#book"`), `${lang} row links to its booking page`);
  assert.ok(fs.existsSync(path.join(root, 'dist', lang, 'weekends', 'thanks', 'index.html')), `${lang} weekends thank-you page`);
  pages.push(['dist', page]);
}

// The pre-order pages (skyn, rye): in every language, linked from their row,
// paid on the page through stripe's embedded checkout (one shared order.js),
// never by e-mail or whatsapp, with links that stay in the language.
const orderJs = fs.readFileSync(path.join(root, 'dist/order.js'), 'utf8');
new vm.Script(orderJs, { filename: 'order.js' });
assert.ok(orderJs.includes("fetch('/api/checkout'") && orderJs.includes("fetch('/api/shop?product='") && orderJs.includes('product: product'), 'order.js: checkout for the page\'s product');
for (const api of ['_stripe', 'checkout', 'shop', 'session-status']) new vm.Script(fs.readFileSync(path.join(root, 'dist', 'api', api + '.js'), 'utf8').replace(/^/, '(function (require, module) {').concat('\n})'), { filename: api + '.js' });
const shopJson = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'shop.json'), 'utf8'));
assert.ok(shopJson.shipping.length, 'shop.json has shipping zones');
const weekend = shopJson.products.weekend;
assert.ok(weekend && weekend.amount === 149000 && weekend.shipping === false && weekend.path === 'weekends', 'shop.json: the weekend, 1490 € per person, not shipped, thanks under weekends/');
assert.deepEqual(weekend.dates.map(d => d.id), ['2026-11-12', '2026-11-19', '2026-11-26', '2026-12-03', '2026-12-10'], 'shop.json: the five weekends, thursday to sunday');
for (const d of weekend.dates) {
  assert.equal(new Date(d.id + 'T12:00:00Z').getUTCDay(), 4, `${d.id} is a thursday`);
  assert.equal(d.places, 20, `${d.id}: 20 places`);
}
for (const api of ['_places']) new vm.Script(fs.readFileSync(path.join(root, 'dist', 'api', api + '.js'), 'utf8').replace(/^/, '(function (require, module) {').concat('\n})'), { filename: api + '.js' });
for (const product of ['skyn', 'rye']) {
  const source = fs.readFileSync(path.join(root, 'dist', product, 'index.html'), 'utf8');
  const p = shopJson.products[product];
  assert.ok(p && p.currency && p.name && p.note, `shop.json: ${product} has a name, a currency and a checkout note`);
  assert.ok(p.amount === null || (Number.isInteger(p.amount) && p.amount > 0), `shop.json: ${product} price is in cents, or null until set`);
  assert.ok(html.includes(`href="${product}/"`), `the ${product} row links to its pre-order page`);
  assert.ok(source.includes(`data-product="${product}"`) && source.includes('src="/order.js'), `${product}: pre-order through the embedded stripe checkout`);
  assert.ok(source.includes('<ol class="steps">'), `${product}: how ordering works, step by step like the weekends page`);
  assert.ok(!/subject=[a-z]+%20(pre-)?order|order on whatsapp/.test(source), `${product}: no orders by e-mail or whatsapp`);
  assert.ok(fs.existsSync(path.join(root, 'dist', product, 'thanks', 'index.html')), `${product}: thank-you page`);
  pages.push(['dist', source]);
  for (const lang of LANGS) {
    const file = path.join(root, 'dist', lang, product, 'index.html');
    assert.ok(fs.existsSync(file), `dist/${lang}/${product}/index.html exists (run python3 scripts/i18n.py build)`);
    const page = fs.readFileSync(file, 'utf8');
    assert.ok(page.includes(`<link rel="canonical" href="https://brinkmannpaul.com/${lang}/${product}/" />`), `${lang} ${product} canonical`);
    assert.ok(new RegExp(`href="/${lang}/${product}/" hreflang="${lang}"[^>]*aria-current="page"`).test(page), `${lang} ${product} marked in the selector`);
    assert.ok(page.includes(`href="/${lang}/#${product}"`), `${lang} ${product} closes back to its own language`);
    assert.ok(fs.readFileSync(path.join(root, 'dist', lang, 'index.html'), 'utf8').includes(`href="/${lang}/${product}/"`), `${lang} row links to its ${product} page`);
    assert.ok(fs.existsSync(path.join(root, 'dist', lang, product, 'thanks', 'index.html')), `${lang} ${product} thank-you page`);
    pages.push(['dist', page]);
  }
}

// The app release lists (cyclemax, cutcake): one e-mail field, kept by
// /api/waitlist in paul's stripe, the app mark at the top, in every language,
// linked from the app's row.
new vm.Script(fs.readFileSync(path.join(root, 'dist', 'api', 'waitlist.js'), 'utf8').replace(/^/, '(function (require, module) {').concat('\n})'), { filename: 'waitlist.js' });
// compaz is live at mycompaz.com: its row and page send people there and ask for ideas, no waitlist.
{
  const source = fs.readFileSync(path.join(root, 'dist', 'compaz', 'index.html'), 'utf8');
  const row = html.slice(html.indexOf('id="compaz"'), html.indexOf('</details>', html.indexOf('id="compaz"')));
  assert.ok(row.includes('href="https://mycompaz.com/"') && row.includes('explore mycompaz.com') && !row.includes('coming soon'), 'compaz: the row opens mycompaz.com, live, not coming soon');
  assert.ok(source.includes('<a class="cta" href="https://mycompaz.com/"') && !source.includes('id="join"') && !source.includes('coming soon'), 'compaz: the page opens mycompaz.com and asks for ideas instead of a waitlist');
  for (const lang of LANGS) assert.ok(fs.readFileSync(path.join(root, 'dist', lang, 'compaz', 'index.html'), 'utf8').includes('href="https://mycompaz.com/"'), `${lang} compaz opens mycompaz.com`);
}
for (const app of ['cyclemax', 'cutcake']) {
  const source = fs.readFileSync(path.join(root, 'dist', app, 'index.html'), 'utf8');
  assert.ok(html.includes(`href="${app}/"`), `the ${app} row links to its release page`);
  assert.ok(fs.readFileSync(path.join(root, 'dist', 'api', 'waitlist.js'), 'utf8').includes(`"${app}"`), `waitlist.js keeps the ${app} list`);
  assert.ok(/<form class="join" id="join"/.test(source) && source.includes('type="email"') && source.includes("fetch('/api/waitlist'") && source.includes(`list: '${app}'`), `${app}: waitlist form posts its own list to /api/waitlist`);
  assert.ok(source.includes('name="company"'), `${app}: honeypot against bots`);
  assert.ok(!source.includes('mailto:brinkmannbuild@gmail.com?subject'), `${app}: sign-ups are kept automatically, never by an e-mail the visitor has to send`);
  assert.ok(/<section class="hero">[\s\S]*?class="app-mark"[\s\S]*?<a class="cta" href="#join">/.test(source) && source.includes('class="cta float"'), `${app}: app mark and release button at the top, floating while reading`);
  for (const script of source.match(/<script>[\s\S]*?<\/script>/g) || []) new vm.Script(script.slice(8, -9), { filename: `${app} inline` });
  pages.push(['dist', source]);
  for (const lang of LANGS) {
    const file = path.join(root, 'dist', lang, app, 'index.html');
    assert.ok(fs.existsSync(file), `dist/${lang}/${app}/index.html exists (run python3 scripts/i18n.py build)`);
    const page = fs.readFileSync(file, 'utf8');
    assert.ok(page.includes(`<link rel="canonical" href="https://brinkmannpaul.com/${lang}/${app}/" />`), `${lang} ${app} canonical`);
    assert.ok(new RegExp(`href="/${lang}/${app}/" hreflang="${lang}"[^>]*aria-current="page"`).test(page), `${lang} ${app} marked in the selector`);
    assert.ok(page.includes(`href="/${lang}/#${app}"`), `${lang} ${app} closes back to its own language`);
    assert.ok(page.includes(`<html lang="${lang}"`) && page.includes('documentElement.lang'), `${lang} ${app} sends its language`);
    assert.ok(fs.readFileSync(path.join(root, 'dist', lang, 'index.html'), 'utf8').includes(`href="/${lang}/${app}/"`), `${lang} row links to its ${app} page`);
    pages.push(['dist', page]);
  }
}

// Every local asset referenced by the pages exists and stays small.
for (const [page, source] of pages) {
  for (const [, local] of source.matchAll(/(?:src|srcset|href|poster)="([^"#]+)"/g)) {
    // /pure/ and /pact are served by the pur project through the proxy in dist/vercel.json.
    if (/^(https?:|mailto:|data:)/.test(local) || local === '/' || local.startsWith('/pure/') || local === '/pact') continue;
    const file = path.join(root, page, local.replace(/^\//, '').split('?')[0]);
    assert.ok(fs.existsSync(file), `Missing ${local}`);
    // A looping clip loads only when it comes near while reading, so it may be larger.
    const limit = /^\/?assets\/video-[a-z-]+\.mp4$/.test(local.split('?')[0]) ? 600 : 300;
    assert.ok(fs.statSync(file).size < limit * 1024, `${local} exceeds ${limit} KB`);
  }
}
const ogImage = html.match(/property="og:image" content="https:\/\/brinkmannpaul\.com\/([^"]+)"/)[1];
assert.ok(fs.existsSync(path.join(root, 'dist', ogImage)), 'og:image exists');

// Search engines: robots.txt points to a sitemap the i18n build writes,
// with every indexable page in every language and none of the thank-you pages.
const robots = fs.readFileSync(path.join(root, 'dist/robots.txt'), 'utf8');
assert.ok(robots.includes('Sitemap: https://brinkmannpaul.com/sitemap.xml') && robots.includes('Disallow: /api/'), 'robots.txt names the sitemap and keeps /api/ out');
const sitemap = fs.readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const researchCount = JSON.parse(fs.readFileSync(path.join(root, 'research', 'articles.json'), 'utf8')).articles.length;
assert.equal(locs.length, (8 + researchCount) * 6, 'sitemap lists seven main pages, the journal index and every study in six languages');

// The research journal: built by scripts/research.py from research/articles.json, every
// article in every language with its study and DOI, listed in the neuroarchitecture row.
{
  const { articles } = JSON.parse(fs.readFileSync(path.join(root, 'research', 'articles.json'), 'utf8'));
  assert.equal(articles.length, 15, 'all fifteen reviewed research articles');
  for (const a of articles) {
    assert.ok(/^10\.\d{4,}\//.test(a.doi), `${a.slug}: has a doi`);
    assert.ok(html.includes(`href="research/${a.slug}/"`), `${a.slug}: teaser in the neuroarchitecture row`);
    for (const lang of ['en', ...LANGS]) {
      const file = path.join(root, 'dist', lang === 'en' ? '' : lang, 'research', a.slug, 'index.html');
      const page = fs.readFileSync(file, 'utf8');
      assert.ok(page.includes(`<html lang="${lang}"`) && page.includes(`https://doi.org/${a.doi}`), `${lang} ${a.slug}: page in its language with the doi`);
      assert.ok(page.includes(`<link rel="canonical" href="https://brinkmannpaul.com/${lang === 'en' ? '' : lang + '/'}research/${a.slug}/">`), `${lang} ${a.slug}: canonical`);
      assert.equal(page.match(/<h2>/g).length, 4, `${lang} ${a.slug}: study, findings, architecture, conclusion`);
      assert.ok(!/[—–↗]/.test(page.replace(/<script[\s\S]*?<\/script>/, '')), `${lang} ${a.slug}: no dashes, no arrows`);
    }
  }
  for (const lang of ['en', ...LANGS]) assert.ok(fs.existsSync(path.join(root, 'dist', lang === 'en' ? '' : lang, 'research', 'index.html')), `${lang}: research list`);
  assert.ok(!html.includes('get in touch'), 'neuroarchitecture: no get in touch button');
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'vercel.json'), 'utf8'));
  assert.ok(vercel.rewrites.some(r => r.source === '/pure/:path+' && r.destination === 'https://purmethod.com/pure/:path+'), 'brinkmannpaul.com/pure shows the pur project');
  assert.ok(html.includes('<a class="row-cta" href="/pure/">explore pure</a>'), 'the pure row opens brinkmannpaul.com/pure');
}
for (const f of ['index.html', 'weekends/index.html', 'skyn/index.html', 'rye/index.html', 'cyclemax/index.html', 'cutcake/index.html', 'compaz/index.html']) {
  for (const lang of ['', ...LANGS.map(l => l + '/')]) assert.ok(!fs.readFileSync(path.join(root, 'dist', lang + f), 'utf8').includes('↗'), `${lang}${f}: no arrows (ios draws them as blue emoji)`);
}
assert.ok(!sitemap.includes('thanks'), 'thank-you pages stay out of the sitemap');
for (const loc of locs) assert.ok(fs.existsSync(path.join(root, 'dist', new URL(loc).pathname, 'index.html')), `sitemap page exists: ${loc}`);

console.log('PASS: intro exits, keyboard, swipe, pinch guard, playback, source error, codec, timeout, reduced motion, legacy API, direct anchor, language switch, missing element, 12 projects with ids, copy and actions, wheel script and drawing, six languages, weekends booking and payment, skyn and rye pre-order pages, cyclemax, cutcake and compaz waitlists, local assets, og image, robots and sitemap.');

// /pact is proxied to the pur project, and /pakt leads there too.
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'dist/vercel.json'), 'utf8'));
assert.ok(vercel.rewrites.some((r) => r.source === '/pact' && r.destination === 'https://purmethod.com/pure/pact'), '/pact is proxied to pure pact');
assert.ok(vercel.redirects.some((r) => r.source === '/pakt' && r.destination === '/pact'), '/pakt leads to /pact');
