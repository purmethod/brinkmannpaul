import Link from "next/link";
import { Logo } from "@/components/logo";
import type { Messages } from "@/i18n";
import type { Locale } from "@/i18n/locales";
import { fill } from "@/i18n/fill";

export function SiteFooter({ t, places, locale }: { t: Messages; places: number; locale: Locale }) {
  const [before, after] = t.footer.houseOf.split("{foundation}");
  return (
    <footer className="mt-auto bg-ink text-paper">
      <div className="wrap">
        <div className="grid gap-12 py-14 md:grid-cols-12 md:py-20">
          <div className="md:col-span-6">
            <Logo foundation={t.foundation} />
            <p className="mt-5 max-w-sm text-[15px] text-paper/70">{fill(t.description, { places }, locale)}</p>
            <p className="mt-3 max-w-sm text-[15px] text-paper/70">
              {before}
              <Link href="/foundation" className="link foundation text-[0.82em] text-paper">{t.foundation}</Link>
              {after}
            </p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-5 text-[15px] md:col-span-6 md:grid-cols-3 [&_a]:decoration-paper/40 [&_a:hover]:text-sun">
            <Link href="/house" className="link tap">{t.nav.house}</Link>
            <Link href="/retreats" className="link tap">{t.nav.retreats}</Link>
            <Link href="/science" className="link tap">{t.nav.science}</Link>
            <Link href="/instructors" className="link tap">{t.nav.instructors}</Link>
            <Link href="/apply" className="link tap">{t.footer.applyInstructor}</Link>
            <Link href="/build" className="link tap">{t.footer.support}</Link>
            <Link href="/account" className="link tap">{t.nav.account}</Link>
            <Link href="/contact" className="link tap">{t.nav.contact}</Link>
          </nav>
        </div>
        <div className="flex flex-col gap-3 border-t border-white/15 py-8 text-[13px] text-paper/70 md:flex-row md:items-center md:justify-between">
          <p className="eyebrow">© <span className="foundation">{t.foundation}</span> · {t.place}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-5 [&_a]:decoration-paper/40">
            <Link href="/privacy" className="link tap">{t.footer.privacy}</Link>
            <Link href="/waiver" className="link tap">{t.footer.waiver}</Link>
            <Link href="/imprint" className="link tap">{t.footer.imprint}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
