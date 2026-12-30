"use client";

import { useEffect, useRef } from "react";

/** one place of the field: its pale hex, and the cells (words, colour) that sit on it */
type Place = { c: number; r: number; top: number; bottom: number; pale: SVGElement; cells: HTMLElement[]; at: number };

/** a pale hex, drawn in the shape of .hex (globals.css) */
function paleHex() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "pale");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", "M26 2H74L98 50L74 98H26L2 50Z");
  svg.append(shape);
  return svg;
}

const near = [[0, -2], [0, 2], [-1, -1], [-1, 1], [1, -1], [1, 1]] as const;
/** how long the comb takes from one hex to the next: mostly quick, now and then a pause */
const step = () => 70 + Math.random() ** 2 * 420;

/**
 * The honeycomb grows. As you scroll, hex by hex, the pale comb and the cells in it come up out of
 * the white, each from a neighbour that is already there, at its own pace: like a comb the bees are
 * still building, never row by row. A hex once there stays.
 *
 * Without JavaScript, with reduced motion, or if this never runs (after 3 s), the comb is simply
 * there: the page's own pale honeycomb shows behind the cells (see .comb-frame in globals.css).
 */
export function CombOpen() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const frame = ref.current?.parentElement;
    const comb = frame?.querySelector<HTMLElement>(":scope > .comb");
    const field = frame?.querySelector<HTMLElement>(":scope > .comb-field");
    if (!frame || !comb || !field) return;
    const cells = Array.from(comb.querySelectorAll<HTMLElement>(":scope > .cell"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cells.forEach((c) => c.setAttribute("data-open", "shown"));
      return;
    }
    cells.forEach((c) => {
      if (c.getAttribute("data-open") !== "shown") c.setAttribute("data-open", "wait");
    });

    let places = new Map<string, Place>();
    let width = 0;
    let first = true;
    const key = (c: number, r: number) => `${c},${r}`;
    const num = (el: Element, name: string) => parseFloat(getComputedStyle(el).getPropertyValue(name));

    const show = (p: Place, delay: number) => {
      p.at = performance.now() + delay;
      p.pale.style.setProperty("--d", `${Math.round(delay)}ms`);
      p.pale.classList.add("on");
      for (const cell of p.cells) {
        if (cell.getAttribute("data-open") === "shown") continue;
        cell.style.setProperty("--open-delay", `${((delay + 260) / 1000).toFixed(3)}s`);
        cell.setAttribute("data-open", "shown");
      }
    };

    // the field for this width: every place of the comb, where the page's honeycomb has its pale hexes
    const build = () => {
      width = window.innerWidth;
      const shownBefore = places.size > 0;
      places = new Map();
      field.replaceChildren();
      const seen = cells.filter((c) => c.offsetParent !== null);
      if (!seen.length) return;
      const fr = frame.getBoundingClientRect();
      const ref0 = seen[0].getBoundingClientRect();
      const w = ref0.width;
      const h = ref0.height;
      const c0 = num(seen[0], "--c");
      const r0 = num(seen[0], "--r");
      const x0 = ref0.left - fr.left - c0 * 0.75 * w;
      const y0 = ref0.top - fr.top - (r0 * h) / 2;
      const n = num(comb, "--n") || 2;
      const height = frame.offsetHeight;
      const bits = document.createDocumentFragment();
      const one = paleHex();
      for (let c = 0; c <= n + 1; c++) {
        for (let r = c % 2 ? -1 : 0; y0 + (r * h) / 2 < height; r += 2) {
          const top = y0 + (r * h) / 2;
          if (top + h <= 0) continue;
          const pale = one.cloneNode(true) as SVGElement;
          pale.style.cssText = `left:${(x0 + c * 0.75 * w).toFixed(2)}px;top:${top.toFixed(2)}px;width:${w.toFixed(2)}px;height:${h.toFixed(2)}px`;
          bits.append(pale);
          places.set(key(c, r), { c, r, top, bottom: top + h, pale, cells: [], at: -1 });
        }
      }
      for (const cell of seen) places.get(key(num(cell, "--c"), num(cell, "--r")))?.cells.push(cell);
      field.append(bits);
      frame.setAttribute("data-grow", "");
      // a new width: what was already there is simply there again
      if (shownBefore) {
        const reach = window.innerHeight - fr.top;
        for (const p of places.values()) if (p.top < reach) show(p, 0);
      }
    };

    // what has come into view grows, out of what is already there
    const grow = () => {
      raf = 0;
      const fr = frame.getBoundingClientRect();
      const vh = window.innerHeight;
      const now = performance.now();
      const due = [...places.values()].filter((p) => p.at < 0 && p.top < vh - fr.top - (p.bottom - p.top) * 0.2);
      if (!due.length) return;
      const dist = new Map<Place, number>();
      for (const p of due) {
        let d = p.bottom < -fr.top ? 0 : Infinity; // passed by already (a jump down the page): at once
        for (const [dc, dr] of near) {
          const q = places.get(key(p.c + dc, p.r + dr));
          if (q && q.at >= 0) d = Math.min(d, Math.max(0, q.at - now) + step());
        }
        dist.set(p, d);
      }
      const left = new Set(due);
      while (left.size) {
        let best: Place | null = null;
        for (const p of left) if (!best || dist.get(p)! < dist.get(best)!) best = p;
        if (!best) break;
        if (dist.get(best) === Infinity) {
          // nothing around it yet: the comb starts here, at the first cell of the page if it is in view,
          // else at the top of what is in view
          const seed = first ? [...left].find((p) => p.cells.some((c) => !c.classList.contains("cell-tint"))) : undefined;
          best = seed ?? [...left].sort((a, b) => a.top - b.top || a.c - b.c)[0];
          dist.set(best, first ? 120 : 0);
        }
        first = false;
        const d = dist.get(best)!;
        left.delete(best);
        show(best, d);
        for (const [dc, dr] of near) {
          const q = places.get(key(best.c + dc, best.r + dr));
          if (q && left.has(q)) dist.set(q, Math.min(dist.get(q)!, d + step()));
        }
      }
    };

    let raf = 0;
    const later = () => {
      if (!raf) raf = requestAnimationFrame(grow);
    };
    let wait: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      if (window.innerWidth === width) return later();
      clearTimeout(wait);
      wait = setTimeout(() => {
        build();
        later();
      }, 120);
    };

    build();
    grow();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(wait);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", onResize);
      field.replaceChildren();
      frame.removeAttribute("data-grow");
    };
  }, []);
  return <span ref={ref} hidden />;
}
