"use client";

import { useEffect, useRef } from "react";

/**
 * A picture in a hex opens large as a hexagon: the hex grows out of its place to fill the screen, the
 * picture cut to the same hexagon all the way, and shrinks back into its place when closed (a tap
 * anywhere, ×, Esc, back). One for the whole site; every link with data-zoom opens in it. While the large
 * picture loads, the hex's own small one stands in. A film plays large, silent and over and over (for those
 * who ask for less motion, its first frame). No words with it, only a free licence's credit where one is
 * needed. Without JavaScript the link is simply the picture, or the film.
 */
export function Zoom({ close }: { close: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    const img = d?.querySelector<HTMLImageElement>(".zoom-picture");
    const vid = d?.querySelector<HTMLVideoElement>(".zoom-video");
    const cap = d?.querySelector<HTMLElement>(".zoom-caption");
    if (!d || !img || !vid || !cap) return;
    vid.muted = true;
    let from: HTMLElement | null = null;
    // what is open large: the picture, or the film
    let pic: HTMLElement = img;
    let busy = false;
    const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // the large hexagon moved and shrunk onto the hex it came from: the same shape, so only a move and a scale
    const folded = () => {
      if (!from) return null;
      const hex = from.getBoundingClientRect();
      const f = pic.getBoundingClientRect();
      if (!f.width || !f.height || !hex.width) return null;
      const dx = hex.left + hex.width / 2 - (f.left + f.width / 2);
      const dy = hex.top + hex.height / 2 - (f.top + f.height / 2);
      return { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${(hex.width / f.width).toFixed(4)}, ${(hex.height / f.height).toFixed(4)})` };
    };

    const unfold = () => {
      const start = folded();
      if (!start || still()) return;
      pic.animate([start, { transform: "none" }], { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    };

    const shut = (back: boolean) => {
      if (!d.open || busy) return;
      busy = true;
      const done = () => {
        busy = false;
        d.removeAttribute("data-leaving");
        d.close();
        img.removeAttribute("src");
        vid.pause();
        vid.removeAttribute("src");
        vid.load();
        from?.focus({ preventScroll: true });
        from = null;
      };
      if (back && (history.state as { zoom?: boolean } | null)?.zoom) history.back();
      const end = folded();
      d.setAttribute("data-leaving", "");
      if (!end || still()) return done();
      pic.animate([{ transform: "none" }, end], { duration: 420, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }).finished.then(
        () => {
          pic.getAnimations().forEach((a) => a.cancel());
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
      // no words under the picture; only the credit a free licence asks for
      cap.textContent = a.dataset.credit ?? "";
      img.alt = a.getAttribute("aria-label") ?? "";
      d.setAttribute("aria-label", img.alt);
      const small = a.querySelector<HTMLElement>(".hex-photo")?.style.backgroundImage ?? "";
      const film = a.dataset.video && !still() ? a.dataset.video : "";
      pic = film ? vid : img;
      img.hidden = Boolean(film);
      vid.hidden = !film;
      // the part of the picture the hexagon keeps, as in the hex; the hex's small picture shows until the large one is in
      pic.style.objectPosition = pic.style.backgroundPosition = a.dataset.focus ?? "";
      pic.style.backgroundImage = small;
      if (film) {
        vid.src = film;
        vid.play().catch(() => {});
      } else img.src = a.dataset.video ? (small.match(/url\("?([^")]+)"?\)/)?.[1] ?? "") : a.href;
      d.showModal();
      history.pushState({ ...(history.state ?? {}), zoom: true }, "");
      unfold();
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
    <dialog ref={ref} className="zoom">
      <button type="button" className="zoom-close" aria-label={close}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 4l12 12M16 4L4 16" />
        </svg>
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- any picture of the site, at its own size */}
      <img className="zoom-picture" alt="" />
      <video className="zoom-picture zoom-video" loop playsInline muted disablePictureInPicture aria-hidden="true" hidden />
      <p className="zoom-caption" />
    </dialog>
  );
}
