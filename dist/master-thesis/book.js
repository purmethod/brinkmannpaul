// Turns the pre-broken pages of the master thesis like a book: a spread on wide
// screens, one page on narrow ones. Arrows, keys, a click on either half of the
// book, a swipe and the contents all turn pages; the address keeps the page (#p12).
(() => {
  const book = document.querySelector('.book');
  const stage = book?.querySelector('.stage');
  const spread = book?.querySelector('.spread');
  const nav = document.querySelector('.book-controls');
  if (!book || !stage || !spread || !nav) return;
  const pages = [...spread.querySelectorAll(':scope > .page')];
  const N = pages.length;
  const prevB = nav.querySelector('.prev');
  const nextB = nav.querySelector('.next');
  const count = nav.querySelector('.count');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.documentElement.classList.add('book-on');
  nav.hidden = false;

  const PAGE_W = 595.28 * 4 / 3;
  const PAGE_H = 841.89 * 4 / 3;
  let single = false;
  let busy = false;
  const fromHash = () => {
    const m = window.location.hash.match(/^#p(\d+)$/);
    return m ? Math.min(N - 1, Math.max(0, Number(m[1]) - 1)) : 0;
  };
  let at = fromHash();

  // A spread shows pages 2s-1 and 2s; the cover (index 0) stands alone on the right.
  const view = a => {
    if (single) return [a];
    const s = Math.ceil(a / 2);
    return [s * 2 - 1, s * 2];
  };
  const valid = x => x >= 0 && x < N;

  function show(x, cls) {
    if (!valid(x)) return;
    const p = pages[x];
    p.classList.add(cls);
    p.removeAttribute('aria-hidden');
    p.inert = false;
  }

  function clear() {
    for (const p of pages) {
      p.classList.remove('at-left', 'at-right', 'at-one');
      p.setAttribute('aria-hidden', 'true');
      p.inert = true;
    }
  }

  function render() {
    clear();
    const v = view(at);
    if (single) show(v[0], 'at-one');
    else { show(v[0], 'at-left'); show(v[1], 'at-right'); }
    const shown = v.filter(valid).map(x => x + 1);
    count.textContent = shown.length > 1 ? `${shown[0]}–${shown[1]} / ${N}` : `${shown[0]} / ${N}`;
    prevB.disabled = single ? at <= 0 : v[0] < 0;
    nextB.disabled = single ? at >= N - 1 : !valid(v[1] + 1);
    const first = shown[0];
    if (window.location.hash !== `#p${first}`) history.replaceState(null, '', first === 1 ? window.location.pathname : `#p${first}`);
  }

  function fit() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    single = W < 760 || W / H < 1.1;
    spread.classList.toggle('is-single', single);
    // A4 in css pixels. Measured from a page it read 0 while every page was still hidden,
    // and the scale became infinite: the page stood unscaled in the middle (iPhone, 2 dec).
    const w = PAGE_W * (single ? 1 : 2);
    const s = Math.min((W * 0.94) / w, (H * 0.94) / PAGE_H);
    spread.style.setProperty('--s', (Number.isFinite(s) && s > 0 ? s : 0.4).toFixed(4));
  }

  function face(idx, back) {
    const f = document.createElement('div');
    f.className = back ? 'face back' : 'face';
    if (valid(idx)) {
      const c = pages[idx].cloneNode(true);
      c.removeAttribute('id');
      c.classList.remove('at-left', 'at-right', 'at-one');
      c.removeAttribute('aria-hidden');
      f.append(c);
    }
    return f;
  }

  function jump(target) {
    if (busy || !valid(target)) return;
    at = target;
    render();
  }

  function go(dir) {
    if (busy) return;
    const v = view(at);
    const target = single ? at + dir : (dir > 0 ? v[1] + 1 : v[0] - 1);
    if (!valid(target)) return;
    if (reduce.matches) { jump(target); return; }
    busy = true;
    const nv = view(target);
    const leaf = document.createElement('div');
    leaf.setAttribute('aria-hidden', 'true');
    clear();
    if (single) {
      leaf.className = dir > 0 ? 'leaf from-one' : 'leaf from-one reverse';
      leaf.append(face(dir > 0 ? at : target), face(-1, true));
      show(dir > 0 ? target : at, 'at-one');
    } else if (dir > 0) {
      leaf.className = 'leaf from-right';
      leaf.append(face(v[1]), face(nv[0], true));
      show(v[0], 'at-left');
      show(nv[1], 'at-right');
    } else {
      leaf.className = 'leaf from-left';
      leaf.append(face(v[0]), face(nv[1], true));
      show(nv[0], 'at-left');
      show(v[1], 'at-right');
    }
    spread.append(leaf);
    leaf.getBoundingClientRect();
    requestAnimationFrame(() => leaf.classList.add('turn'));
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      leaf.remove();
      at = target;
      busy = false;
      render();
    };
    leaf.addEventListener('transitionend', event => { if (event.propertyName === 'transform') done(); });
    window.setTimeout(done, 1500);
  }

  prevB.addEventListener('click', () => go(-1));
  nextB.addEventListener('click', () => go(1));

  spread.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link) {
      if (link.dataset.go) { event.preventDefault(); jump(Number(link.dataset.go)); }
      return;
    }
    const box = spread.getBoundingClientRect();
    go(event.clientX < box.left + box.width / 2 ? -1 : 1);
  });

  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const k = event.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { event.preventDefault(); go(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { event.preventDefault(); go(-1); }
    else if (k === 'Home') { event.preventDefault(); jump(0); }
    else if (k === 'End') { event.preventDefault(); jump(N - 1); }
  });

  let touch = null;
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touch) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  window.addEventListener('hashchange', () => jump(fromHash()));
  window.addEventListener('resize', () => { fit(); render(); });
  fit();
  render();
})();
