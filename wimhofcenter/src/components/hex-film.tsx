"use client";

import { useEffect, useRef } from "react";

/**
 * The film in a hex gets its file once the page itself is loaded and the film is near, within a screen or so:
 * it is the largest file here and would only hold up the first screen. The browser itself then plays it while
 * it is in view and rests it out of sight (autoplay, muted). Until then, and for those who ask for less
 * motion, its first frame stands in.
 */
export function HexFilm() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const films = Array.from(ref.current?.parentElement?.querySelectorAll<HTMLVideoElement>(".hex-video > video[data-src]") ?? []);
    if (!films.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const near = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          near.unobserve(target);
          const film = target as HTMLVideoElement;
          film.muted = true;
          film.src = film.dataset.src!;
        }
      },
      { rootMargin: "100% 0px" },
    );
    const start = () => films.forEach((f) => near.observe(f));
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      near.disconnect();
    };
  }, []);
  return <span ref={ref} hidden />;
}
