"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { LANG_TAG, LANGUAGE_NAME, LETTERS, LOCALES, isLive, type Locale } from "@/i18n/locales";
import type { Messages } from "@/i18n";

type Words = Pick<Messages, "nav" | "menu" | "language" | "place" | "foundation">;

/**
 * A hexagon with three lines; open, the lines become an X. One drawing for each size, at its own size
 * (never scaled): the stroke is 2px everywhere and every straight line lies on whole pixels.
 */
function MenuMark({ height: H, open, className }: { height: number; open: boolean; className: string }) {
  const side = (H - 2) / Math.sqrt(3);
  const W = Math.ceil(2 * side + 2.7);
  const x0 = (W - 2 * side) / 2;
  const r = (n: number) => Math.round(n * 100) / 100;
  const points = [
    [x0 + side / 2, 1],
    [x0 + 1.5 * side, 1],
    [x0 + 2 * side, H / 2],
    [x0 + 1.5 * side, H - 1],
    [x0 + side / 2, H - 1],
    [x0, H / 2],
  ]
    .map(([x, y]) => `${r(x)} ${r(y)}`)
    .join(" ");
  const gap = Math.round(H / 6.4);
  const mid = H / 2;
  const half = Math.round(H / 4.5);
  const cx = Math.round(W / 2);
  return (
    <svg aria-hidden="true" width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" stroke="currentColor" strokeWidth="2" className={`menu-mark shrink-0 ${className}`}>
      <polygon points={points} fill={open ? "#faa61a" : "none"} />
      {[mid - gap, mid, mid + gap].map((y, n) => (
        <line
          key={n}
          x1={cx - half}
          x2={cx + half}
          y1={y}
          y2={y}
          style={{
            transform: open ? (n === 0 ? `translateY(${gap}px) rotate(45deg)` : n === 1 ? "scaleX(0)" : `translateY(-${gap}px) rotate(-45deg)`) : "none",
            opacity: open && n === 1 ? 0 : 1,
          }}
        />
      ))}
    </svg>
  );
}

export function SiteHeader({ locale, t }: { locale: Locale; t: Words }) {
  const pathname = usePathname();
  // the menu belongs to the page it was opened on: another page closes it, and going back does not open it again
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(pathname);
  if (page !== pathname) {
    setPage(pathname);
    setOpen(false);
  }
  const opener = useRef<HTMLButtonElement>(null);
  /** the page one is on already: the menu closes and the page is at its top (any other closes it by arriving) */
  const stay = (href: string) => () => {
    if (href !== pathname) return;
    setOpen(false);
    window.scrollTo(0, 0);
  };

  // out of the way while reading, back as soon as you scroll up
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // open: the page behind holds still and rests, so the Tab key stays with the header and the menu
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const behind = document.querySelectorAll("#main, body > footer");
    root.style.overflow = "hidden";
    behind.forEach((el) => el.setAttribute("inert", ""));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      opener.current?.focus();
    };
    // a tablet turned on its side has the links in the header: the menu goes, and the page with it wakes
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = "";
      behind.forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  const NAV = [
    { href: "/house", label: t.nav.house },
    { href: "/retreats", label: t.nav.retreats },
    { href: "/science", label: t.nav.science },
    { href: "/instructors", label: t.nav.instructors },
    { href: "/apply", label: t.nav.apply },
    { href: "/build", label: t.nav.build },
  ];
  const menu = [{ href: "/", label: t.nav.home }, ...NAV, { href: "/contact", label: t.nav.contact }, { href: "/account", label: t.nav.account }];

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-[var(--ease-calm)] ${hidden && !open ? "-translate-y-full" : ""}`}
      >
        {/* the languages, in letters, right at the top */}
        <div className="bg-ink text-paper">
          <div className="wrap flex h-8 items-center justify-between gap-4">
            <p className="eyebrow hidden text-[11px] text-paper/70 sm:block">{t.place}</p>
            <nav aria-label={t.language} className="ms-auto">
              <ul className="flex items-center gap-0 text-[12px] min-[360px]:gap-1 font-semibold tracking-[0.08em]">
                {LOCALES.map((code) => (
                  <li key={code}>
                    {isLive(code) ? (
                      <a
                        href={`/lang/${code}?to=${encodeURIComponent(pathname)}`}
                        hrefLang={LANG_TAG[code]}
                        title={LANGUAGE_NAME[code]}
                        aria-current={code === locale ? "true" : undefined}
                        rel="nofollow"
                        className="relative flex h-8 min-w-8 items-center justify-center px-1.5 text-paper/70 transition-colors after:absolute after:inset-x-0 after:-bottom-2 after:top-0 hover:text-paper aria-[current=true]:text-sun"
                      >
                        <span data-letter>{LETTERS[code]}</span>
                        <span className="sr-only" lang={LANG_TAG[code]}> {LANGUAGE_NAME[code]}</span>
                      </a>
                    ) : (
                      // not open yet: the letters are there, the language comes once the English is finished
                      <span aria-disabled="true" title={`${LANGUAGE_NAME[code]} · soon`} className="flex h-8 min-w-8 cursor-default items-center justify-center px-1.5 text-paper/35">
                        <span data-letter>{LETTERS[code]}</span>
                        <span className="sr-only" lang={LANG_TAG[code]}> {LANGUAGE_NAME[code]}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <div className="border-b border-line bg-paper">
          <div className="wrap flex h-16 items-center justify-between md:h-[76px]">
            <Link href="/">
              <Logo foundation={t.foundation} />
            </Link>
            <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] font-medium lg:flex">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                  className="opacity-80 transition-opacity hover:opacity-100 aria-[current=page]:opacity-100 aria-[current=page]:underline aria-[current=page]:decoration-sun aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[8px]"
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/account" className="opacity-80 transition-opacity hover:opacity-100">
                {t.nav.account}
              </Link>
            </nav>
            {/* a hexagon with three lines; open, the lines become an X */}
            <button
              ref={opener}
              type="button"
              className="-me-2 flex h-12 w-12 items-center justify-center lg:hidden"
              aria-expanded={open}
              aria-controls="menu"
              aria-label={open ? t.menu.close : t.menu.open}
              onClick={() => setOpen(!open)}
            >
              {/* as tall as the name beside it: from the top of the foundation's letters to the foot of the Center's */}
              <MenuMark height={32} open={open} className="translate-y-[6px] md:hidden" />
              <MenuMark height={38} open={open} className="hidden translate-y-[5px] md:block" />
            </button>
          </div>
        </div>
      </header>

      {/* under the header, so its X closes the menu where the lines opened it */}
      <div
        id="menu"
        hidden={!open}
        className="fixed inset-0 z-30 overflow-y-auto bg-ink text-paper lg:hidden"
      >
        <nav aria-label={t.menu.label} className="wrap flex flex-col pb-12 pt-[116px]">
          {menu.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={stay(item.href)}
              aria-current={item.href === "/" ? (pathname === "/" ? "page" : undefined) : pathname.startsWith(item.href) ? "page" : undefined}
              className="rise flex items-center justify-between border-b border-white/15 py-[clamp(0.6rem,1.6vh,0.9rem)] text-[clamp(1.5rem,4.4vh,2rem)] font-bold uppercase leading-none aria-[current=page]:text-sun"
              style={{ ["--rise-delay" as string]: `${i * 0.04}s` }}
            >
              {item.label}
              <span aria-hidden="true" className="flip-rtl text-[18px] font-normal text-white/40">→</span>
            </Link>
          ))}
          <Link href="/retreats" onClick={stay("/retreats")} className="rise btn btn-sun mt-8 w-full" style={{ ["--rise-delay" as string]: `${menu.length * 0.04}s` }}>
            {t.menu.cta}
          </Link>
          <p className="eyebrow mt-10 text-white/55">{t.place}</p>
        </nav>
      </div>
    </>
  );
}
