"use client";

import { useEffect } from "react";

/**
 * Opens and closes the texts behind the hexes (dialog.sheet). A hex is a link to #id: with this,
 * the text opens over the page, the address gets #id (so back closes it, and the link can be
 * shared), and closing it in any way takes the #id away again.
 */
export function SheetControl() {
  useEffect(() => {
    const find = (id: string) => {
      const el = id ? document.getElementById(id) : null;
      return el instanceof HTMLDialogElement && el.classList.contains("sheet") ? el : null;
    };
    const all = () => Array.from(document.querySelectorAll<HTMLDialogElement>("dialog.sheet"));
    const here = () => {
      try {
        return decodeURIComponent(location.hash.slice(1));
      } catch {
        return "";
      }
    };
    const open = (d: HTMLDialogElement, push: boolean) => {
      if (!d.open) d.showModal();
      d.scrollTop = 0;
      if (push) history.pushState({ sheet: d.id }, "", `#${d.id}`);
    };
    // the address follows: a sheet open is #id, the page alone has no #
    const sync = () => {
      const d = find(here());
      all().forEach((o) => {
        if (o.open && o !== d) {
          o.dataset.quiet = "1";
          o.close();
        }
      });
      if (d && !d.open) open(d, false);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const t = e.target as Element | null;
      const closer = t?.closest?.("[data-sheet-close]");
      if (closer) {
        closer.closest("dialog")?.close();
        return;
      }
      // a tap beside the sheet, on the veil
      if (t instanceof HTMLDialogElement && t.classList.contains("sheet")) {
        const r = t.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) t.close();
        return;
      }
      const a = t?.closest?.("a[data-sheet]");
      const d = a ? find(a.getAttribute("data-sheet") ?? "") : null;
      if (!d) return;
      e.preventDefault();
      open(d, true);
    };
    // a link inside a sheet to a place on this page (#spot) that is not a sheet: the sheet steps
    // aside first, before the page moves there (a Link to a # fires no hashchange)
    const onLeave = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href^='#']");
      const d = a?.closest("dialog.sheet");
      if (!a || !(d instanceof HTMLDialogElement) || !d.open) return;
      if (a.hasAttribute("data-sheet") || find(a.getAttribute("href")!.slice(1))) return;
      d.dataset.quiet = "1";
      d.close();
    };
    // closed (×, Esc, the veil): the #id goes, by going back if we put it there
    const onClose = (e: Event) => {
      const d = e.target;
      if (!(d instanceof HTMLDialogElement) || !d.classList.contains("sheet")) return;
      if (d.dataset.quiet) {
        delete d.dataset.quiet;
        return;
      }
      if (here() !== d.id) return;
      if ((history.state as { sheet?: string } | null)?.sheet === d.id) history.back();
      else history.replaceState(null, "", location.pathname + location.search);
    };

    document.addEventListener("click", onLeave, true);
    document.addEventListener("click", onClick);
    // "close" does not bubble: it is caught on its way down
    document.addEventListener("close", onClose, true);
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    sync();
    return () => {
      document.removeEventListener("click", onLeave, true);
      document.removeEventListener("click", onClick);
      document.removeEventListener("close", onClose, true);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
      all().forEach((o) => {
        if (o.open) {
          o.dataset.quiet = "1";
          o.close();
        }
      });
    };
  }, []);
  return null;
}
