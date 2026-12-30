"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** the line at the top waits this long: a page that comes sooner needs none */
const SLOW_MS = 300;
/** and it never stays for good, should the other page not come at all */
const GIVE_UP_MS = 12_000;

let slow = 0;
let giveUp = 0;
function rest() {
  window.clearTimeout(slow);
  window.clearTimeout(giveUp);
  delete document.documentElement.dataset.going;
}

/**
 * Getting around, for the whole site. A link to a place on the same page (#join, #spot) glides there, at
 * every tap, and goes into the history the way the router writes it: left to the browser, going back to
 * such an address later kept the other page on the screen. And when another page takes a moment to come,
 * a thin line at the top says the tap was heard. Without JavaScript the browser does all of it by itself.
 */
export function Ways() {
  const pathname = usePathname();

  // the page is here
  useEffect(rest, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;

      const href = a.getAttribute("href")!;
      if (href.startsWith("#")) {
        // the texts behind the hexes open by themselves (SheetControl)
        if (e.defaultPrevented) return;
        const place = document.getElementById(decodeURIComponent(href.slice(1)));
        if (!place || place instanceof HTMLDialogElement) return;
        e.preventDefault();
        if (location.hash !== href) history.pushState(null, "", href);
        const still = place.id === "main" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        place.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
        // the keyboard and the screen reader go on from there
        if (place.tabIndex < 0 && !place.hasAttribute("tabindex")) place.setAttribute("tabindex", "-1");
        place.focus({ preventScroll: true });
        return;
      }

      // another page of ours: not a picture, a calendar file or a picture that opens large
      if (a.origin !== location.origin || a.pathname === location.pathname || /\.\w+$/.test(a.pathname) || a.dataset.zoom !== undefined) return;
      rest();
      slow = window.setTimeout(() => (document.documentElement.dataset.going = ""), SLOW_MS);
      giveUp = window.setTimeout(rest, GIVE_UP_MS);
    };
    document.addEventListener("click", onClick);
    // back to a page the browser kept as it was left
    window.addEventListener("pageshow", rest);
    window.addEventListener("popstate", rest);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("pageshow", rest);
      window.removeEventListener("popstate", rest);
    };
  }, []);
  return null;
}
