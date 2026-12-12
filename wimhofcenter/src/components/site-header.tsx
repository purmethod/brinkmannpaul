"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { LANGUAGE_NAME, LETTERS, LOCALES, type Locale } from "@/i18n/locales";
import type { Messages } from "@/i18n";

type Words = Pick<Messages, "nav" | "menu" | "language" | "place" | "foundation">;

export function SiteHeader({ locale, t }: { locale: Locale; t: Words }) {
  const pathname = usePathname();
  // the menu belongs to the page it was opened on: navigating closes it
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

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

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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
            <nav aria-label={t.language} className="ml-auto">
              <ul className="flex items-center gap-1 text-[12px] font-semibold tracking-[0.08em]">
                {LOCALES.map((code) => (
                  <li key={code}>
                    <a
                      href={`/lang/${code}?to=${encodeURIComponent(pathname)}`}
                      hrefLang={code === "pt" ? "pt-BR" : code}
                      lang={code === "pt" ? "pt-BR" : code}
                      title={LANGUAGE_NAME[code]}
                      aria-current={code === locale ? "true" : undefined}
                      rel="nofollow"
                      className="flex h-8 min-w-8 items-center justify-center px-1.5 text-paper/70 transition-colors hover:text-paper aria-[current=true]:text-sun"
                    >
                      <span data-letter>{LETTERS[code]}</span>
                      <span className="sr-only"> {LANGUAGE_NAME[code]}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <div className="border-b border-line bg-paper/95 backdrop-blur-md">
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
              type="button"
              className="-mr-2 flex h-12 w-12 items-center justify-center lg:hidden"
              aria-expanded={open}
              aria-controls="menu"
              aria-label={open ? t.menu.close : t.menu.open}
              onClick={() => setOpen(!open)}
            >
              {/* one drawing, one stroke: 2px everywhere, on whole pixels, so every line is equally sharp */}
              <svg aria-hidden="true" width="42" height="36" viewBox="0 0 42 36" fill="none" stroke="currentColor" strokeWidth="2" className="menu-mark block shrink-0">
                <polygon
                  points="11.19 1 30.81 1 40.63 18 30.81 35 11.19 35 1.37 18"
                  fill={open ? "#faa61a" : "none"}
                />
                {[12, 18, 24].map((y, n) => (
                  <line
                    key={y}
                    x1="13"
                    x2="29"
                    y1={y}
                    y2={y}
                    style={{
                      transform: open ? (n === 0 ? "translateY(6px) rotate(45deg)" : n === 1 ? "scaleX(0)" : "translateY(-6px) rotate(-45deg)") : "none",
                      opacity: open && n === 1 ? 0 : 1,
                    }}
                  />
                ))}
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* under the header, so its X closes the menu where the lines opened it */}
      <div
        id="menu"
        role="dialog"
        aria-modal="true"
        aria-label={t.menu.label}
        hidden={!open}
        className="fixed inset-0 z-30 overflow-y-auto bg-ink text-paper lg:hidden"
      >
        <nav aria-label={t.menu.label} className="wrap flex flex-col pb-12 pt-[116px]">
          {menu.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === "/" ? (pathname === "/" ? "page" : undefined) : pathname.startsWith(item.href) ? "page" : undefined}
              className="rise flex items-center justify-between border-b border-white/15 py-[clamp(0.6rem,1.6vh,0.9rem)] text-[clamp(1.5rem,4.4vh,2rem)] font-bold uppercase leading-none aria-[current=page]:text-sun"
              style={{ ["--rise-delay" as string]: `${i * 0.04}s` }}
            >
              {item.label}
              <span aria-hidden="true" className="text-[18px] font-normal text-white/40">→</span>
            </Link>
          ))}
          <Link href="/retreats" className="rise btn btn-sun mt-8 w-full" style={{ ["--rise-delay" as string]: `${menu.length * 0.04}s` }}>
            {t.menu.cta}
          </Link>
          <p className="eyebrow mt-10 text-white/55">{t.place}</p>
        </nav>
      </div>
    </>
  );
}
