import Link from "next/link";
import { Logo } from "@/components/logo";
import { site } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="mt-auto">
      <div className="wrap">
        <div className="hairline grid gap-12 py-14 md:grid-cols-12 md:py-20">
          <div className="md:col-span-6">
            <Logo foundation />
            <p className="mt-5 max-w-sm text-[15px] text-mute">{site.description}</p>
            <p className="mt-3 max-w-sm text-[15px] text-mute">
              A house of the <span className="foundation text-[0.82em] text-ink">{site.foundation}</span>.
            </p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-3 text-[15px] md:col-span-6 md:grid-cols-3">
            <Link href="/house" className="link">The House</Link>
            <Link href="/retreats" className="link">Retreats</Link>
            <Link href="/instructors" className="link">Instructors</Link>
            <Link href="/apply" className="link">Apply as an instructor</Link>
            <Link href="/build" className="link">Support the center</Link>
            <Link href="/account" className="link">Account</Link>
            <Link href="/contact" className="link">Contact</Link>
          </nav>
        </div>
        <div className="flex flex-col gap-3 pb-10 text-[13px] text-mute md:flex-row md:items-center md:justify-between">
          <p className="eyebrow">© <span className="foundation">{site.foundation}</span> · {site.place}</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="link">Privacy</Link>
            <Link href="/waiver" className="link">Waiver</Link>
            <Link href="/imprint" className="link">Imprint</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
