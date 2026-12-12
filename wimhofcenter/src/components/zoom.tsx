"use client";

import { useEffect, useRef } from "react";

/** the hexagon of a hex (as in .hex), as shares of its box */
const HEX = [[0.26, 0.02], [0.74, 0.02], [0.98, 0.5], [0.74, 0.98], [0.26, 0.98], [0.02, 0.5]] as const;
/** the whole picture, with as many corners, each where the hexagon's corner goes */
const WHOLE = "polygon(0% 0%, 100% 0%, 100% 50%, 100% 100%, 0% 100%, 0% 50%)";

/**
 * A picture in a hex opens large: the hexagon unfolds out of its place into the whole picture, and
 * folds back into it when closed (a tap anywhere, ×, Esc, back). One for the whole site; every link
 * with data-zoom opens in it. Without JavaScript the link is simply the picture.
 */
export function Zoom({ close }: { close: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    const img = d?.querySelector<HTMLImageElement>(".zoom-picture");
    const cap = d?.querySelector<HTMLElement>(".zoom-caption");
    if (!d || !img || !cap) return;
    let from: HTMLElement | null = null;
    let busy = false;
    const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // the picture as it stood in its hex: cropped to cover the hex, then cut to the hexagon
    const folded = () => {
      if (!from || !img.naturalWidth) return null;
      const hex = from.getBoundingClientRect();
      const f = img.getBoundingClientRect();
      if (!f.width || !hex.width) return null;
      const k = Math.max(hex.width / img.naturalWidth, hex.height / img.naturalHeight) / (f.width / img.naturalWidth);
      const rw = hex.width / k;
      const rh = hex.height / k;
      const left = (f.width - rw) / 2;
      const top = (f.height - rh) / 2;
      const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
      const clip = `polygon(${HEX.map(([x, y]) => `${pct(left + x * rw, f.width)} ${pct(top + y * rh, f.height)}`).join(", ")})`;
      const dx = hex.left + hex.width / 2 - (f.left + f.width / 2);
      const dy = hex.top + hex.height / 2 - (f.top + f.height / 2);
      return { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k.toFixed(4)})`, clipPath: clip };
    };

    const unfold = () => {
      const start = folded();
      if (!start || still()) return;
      img.animate([start, { transform: "none", clipPath: WHOLE }], { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    };

    const shut = (back: boolean) => {
      if (!d.open || busy) return;
      busy = true;
      const done = () => {
        busy = false;
        d.removeAttribute("data-leaving");
        d.close();
        img.removeAttribute("src");
        from?.focus({ preventScroll: true });
        from = null;
      };
      if (back && (history.state as { zoom?: boolean } | null)?.zoom) history.back();
      const end = folded();
      d.setAttribute("data-leaving", "");
      if (!end || still()) return done();
      img.animate([{ transform: "none", clipPath: WHOLE }, end], { duration: 420, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }).finished.then(
        () => {
          img.getAnimations().forEach((a) => a.cancel());
          done();
        },
        done,
      );
    };

    const onClick = (e: MouseEvent) => {
      if (d.open) {
        e.preventDefault();
        shut(true);
        return;
      }
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-zoom]");
      if (!a) return;
      e.preventDefault();
      from = a;
      cap.textContent = a.dataset.caption || a.getAttribute("aria-label") || "";
      img.alt = a.getAttribute("aria-label") ?? "";
      img.onload = null;
      img.src = a.href;
      d.showModal();
      history.pushState({ ...(history.state ?? {}), zoom: true }, "");
      if (img.complete && img.naturalWidth) unfold();
      else img.onload = unfold;
    };
    const onCancel = (e: Event) => {
      e.preventDefault();
      shut(true);
    };
    // back closes the picture, not the page
    const onPop = () => shut(false);

    document.addEventListener("click", onClick);
    d.addEventListener("cancel", onCancel);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick);
      d.removeEventListener("cancel", onCancel);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  return (
    <dialog ref={ref} className="zoom" aria-labelledby="zoom-caption">
      <button type="button" className="zoom-close" aria-label={close}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 4l12 12M16 4L4 16" />
        </svg>
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- any picture of the site, at its own size */}
      <img className="zoom-picture" alt="" />
      <p className="zoom-caption" id="zoom-caption" />
    </dialog>
  );
}
