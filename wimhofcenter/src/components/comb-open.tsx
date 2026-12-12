"use client";

import { useEffect, useRef } from "react";

/**
 * Shows the cells of the honeycomb above it as they scroll into view, softly, one after the other.
 * Cells wait closed (data-open="wait") until then; a cell once opened stays open.
 */
export function CombOpen({ step = 0.14 }: { step?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const comb = ref.current?.parentElement?.querySelector(".comb");
    if (!comb) return;
    const cells = Array.from(comb.querySelectorAll<HTMLElement>(":scope > .cell"));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) {
      cells.forEach((c) => c.setAttribute("data-open", "shown"));
      return;
    }
    cells.forEach((c) => {
      if (c.getAttribute("data-open") !== "shown") c.setAttribute("data-open", "wait");
    });
    const io = new IntersectionObserver(
      (entries) => {
        // one after the other as the eye reads them: from the top, then from the left
        const coming = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
          .map((e) => e.target as HTMLElement);
        coming.forEach((cell, i) => {
          cell.style.setProperty("--open-delay", `${(i * step).toFixed(3)}s`);
          cell.setAttribute("data-open", "shown");
          io.unobserve(cell);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.2 },
    );
    // a cell a layout leaves out (display: none) is never seen: it is simply not watched
    cells.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [step]);
  return <span ref={ref} hidden />;
}
