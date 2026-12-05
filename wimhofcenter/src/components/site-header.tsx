"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { site } from "@/content/site";

const NAV = [
  { href: "/house", label: "The House" },
  { href: "/retreats", label: "Retreats" },
  { href: "/instructors", label: "Instructors" },
  { href: "/apply", label: "Apply" },
  { href: "/build", label: "Help build" },
];

export function SiteHeader() {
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
      setHidden(y > last && y > 120);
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

  return (
    <>
      <header
        className={`pointer-events-none fixed inset-x-0 top-0 z-40 text-white mix-blend-difference transition-transform duration-500 ease-[var(--ease-calm)] ${hidden ? "-translate-y-full" : ""}`}
      >
        <div className="wrap flex h-[72px] items-center justify-between md:h-[88px]">
          <Link href="/" className="pointer-events-auto" aria-label={`${site.foundation} · ${site.name}, home`}>
            <Logo foundation />
          </Link>
          <nav aria-label="Main" className="pointer-events-auto hidden items-center gap-9 text-[14px] md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                className="opacity-80 transition-opacity hover:opacity-100 aria-[current=page]:opacity-100 aria-[current=page]:underline aria-[current=page]:underline-offset-[6px]"
              >
                {item.label}
              </Link>
            ))}
            <Link href="/account" className="opacity-80 transition-opacity hover:opacity-100">
              Account
            </Link>
          </nav>
          <button
            type="button"
            className="pointer-events-auto -mr-2 flex h-11 items-center px-2 text-[14px] md:hidden"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(true)}
          >
            Menu
          </button>
        </div>
      </header>

      <div
        id="menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!open}
        className="fixed inset-0 z-50 bg-ink text-paper md:hidden"
      >
        <div className="wrap flex h-[72px] items-center justify-between">
          <Link href="/" aria-label={`${site.foundation} · ${site.name}, home`}>
            <Logo foundation />
          </Link>
          <button type="button" className="-mr-2 flex h-11 items-center px-2 text-[14px]" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <nav aria-label="Menu" className="wrap mt-10 flex flex-col">
          {[{ href: "/", label: "Home" }, ...NAV, { href: "/account", label: "Account" }].map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className="rise border-b border-white/15 py-4 font-serif text-[2.6rem] leading-none"
              style={{ ["--rise-delay" as string]: `${i * 0.05}s` }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="wrap eyebrow absolute bottom-10 text-white/55">{site.place}</p>
      </div>
    </>
  );
}
