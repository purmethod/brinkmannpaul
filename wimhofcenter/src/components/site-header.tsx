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
  { href: "/apply", label: "Apply as instructor" },
  { href: "/build", label: "Support" },
];

export function SiteHeader() {
  const pathname = usePathname();
  // the menu belongs to the page it was opened on: navigating closes it
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  // out of the way while reading, back as soon as you scroll up
  const [hidden, setHidden] = useState(false);
  // once the page has moved, the header gets its own white ground, so nothing shows through the logo
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    // a page opened halfway down (back button, reload) starts solid
    const first = requestAnimationFrame(() => setSolid(window.scrollY > 40));
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const menu = [{ href: "/", label: "Home" }, ...NAV, { href: "/account", label: "Account" }];

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[transform,background-color] duration-500 ease-[var(--ease-calm)] ${
          solid && !open
            ? "border-b border-line bg-paper/95 text-ink backdrop-blur-md"
            : "pointer-events-none text-white mix-blend-difference"
        } ${hidden && !open ? "-translate-y-full" : ""}`}
      >
        <div className="wrap flex h-[76px] items-center justify-between md:h-[92px]">
          <Link href="/" className="pointer-events-auto" aria-label={`${site.foundation} · ${site.name}, home`}>
            <Logo foundation />
          </Link>
          <nav aria-label="Main" className="pointer-events-auto hidden items-center gap-9 text-[14px] lg:flex">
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
          {/* three lines; open, they turn into an X */}
          <button
            type="button"
            className="pointer-events-auto -mr-3 flex h-12 w-12 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            <span aria-hidden="true" className="relative block h-[14px] w-[24px]">
              {[0, 1, 2].map((n) => (
                <span
                  key={n}
                  className={`absolute left-0 block h-[1.5px] w-full rounded-full bg-current transition-[transform,opacity] duration-300 ease-[var(--ease-calm)] ${
                    n === 0 ? "top-0" : n === 1 ? "top-[6.25px]" : "top-[12.5px]"
                  } ${
                    open
                      ? n === 0
                        ? "translate-y-[6.25px] rotate-45"
                        : n === 1
                          ? "scale-x-0 opacity-0"
                          : "-translate-y-[6.25px] -rotate-45"
                      : ""
                  }`}
                />
              ))}
            </span>
          </button>
        </div>
      </header>

      {/* under the header, so its X closes the menu where the three lines opened it */}
      <div
        id="menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!open}
        className="fixed inset-0 z-30 overflow-y-auto bg-ink text-paper lg:hidden"
      >
        <nav aria-label="Menu" className="wrap flex flex-col pb-12 pt-[104px]">
          {menu.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === "/" ? (pathname === "/" ? "page" : undefined) : pathname.startsWith(item.href) ? "page" : undefined}
              className="rise flex items-center justify-between border-b border-white/15 py-[clamp(0.7rem,1.9vh,1rem)] font-serif text-[clamp(1.9rem,5.4vh,2.4rem)] leading-none aria-[current=page]:text-glacier"
              style={{ ["--rise-delay" as string]: `${i * 0.04}s` }}
            >
              {item.label}
              <span aria-hidden="true" className="font-sans text-[18px] text-white/40">→</span>
            </Link>
          ))}
          <Link
            href="/retreats#weekends"
            className="rise btn btn-light mt-8 w-full"
            style={{ ["--rise-delay" as string]: `${menu.length * 0.04}s` }}
          >
            Apply for a Retreat
          </Link>
          <p className="eyebrow mt-10 text-white/55">{site.place}</p>
        </nav>
      </div>
    </>
  );
}
