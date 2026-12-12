import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { ViceMark } from "@/components/press-marks";
import { houseFilms, housePhotos, houseSources, houseText, houseWords as w, snezkaWiki, type HouseSheet } from "@/content/house";
import { house } from "@/content/site";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";
import { placesFor } from "@/lib/db/rules";
import { getBeds } from "@/lib/queries";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getMessages();
  return { title: t.home.house, description: houseText.house[0][locale] };
}

/**
 * About the house, as a honeycomb: first what it is (17 places, Thursday to Sunday, who leads
 * it, known from VICE), and in between its story, each part a hex that opens its text.
 * Pictures of the house and stills from the films join as hexes once Paul has them (content/house.ts).
 */
export default async function HousePage() {
  const { locale, t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const beds = await getBeds();
  const photos = housePhotos.filter((p) => p.src);
  const photo = (i: number): Cell[] => {
    const p = photos[i];
    return p ? [{ key: `photo-${p.key}`, tone: "ice", image: p.src, label: p.alt[locale] }] : [];
  };
  // a film opens its teaser first; from there, the film itself
  // known from VICE: its own mark, and its name for those who hear the page
  const films: Cell[] = houseFilms.map((f) => ({
    key: `film-${f.key}`,
    tone: "deep",
    eyebrow: w.known[locale],
    title:
      f.key === "vice" ? (
        <>
          <ViceMark className="press-mark" />
          <span className="sr-only">{f.by}</span>
        </>
      ) : (
        f.by
      ),
    titleClass: "film-mark",
    sheet: f.key,
  }));

  const cells: Cell[] = [
    { key: "title", tone: "glacier", eyebrow: e.house, title: h.house, h1: true, sheet: "house", image: house.heroImage },
    ...films,
    { key: "places", tone: "sun", eyebrow: e.group, title: fill(t.weekends.places, { n: placesFor(beds) }, locale), href: "/retreats" },
    { key: "base", tone: "cream", eyebrow: w.baseEyebrow[locale], title: w.baseTitle[locale], sheet: "base" },
    ...photo(0),
    { key: "days", tone: "sea", eyebrow: w.daysEyebrow[locale], title: w.daysTitle[locale], long: true, href: "/retreats" },
    { key: "sceptic", tone: "navy", eyebrow: "2013", title: w.scepticTitle[locale], sheet: "sceptic" },
    ...photo(1),
    { key: "team", tone: "ice", eyebrow: e.instructors, title: w.team[locale], href: "/instructors" },
    { key: "study", tone: "glacier", eyebrow: "2014", title: w.studyTitle[locale], long: true, sheet: "study" },
    { key: "sleep", tone: "cream", eyebrow: e.sleep, title: h.sleep, long: true, href: "/retreats" },
    ...photo(2),
    { key: "peak", tone: "ice", eyebrow: w.peakEyebrow[locale], title: w.peakTitle[locale], long: true, sheet: "peak" },
    { key: "waterfall", tone: "sea", eyebrow: t.home.tease.waterfall, title: t.home.waterfall, long: true, href: "/waterfall" },
    {
      key: "foundation",
      tone: "cream",
      eyebrow: h.foundation,
      title: <span className="foundation block text-[0.62em] leading-[1.35]">{t.foundation}</span>,
      href: "/foundation",
    },
    ...photos.slice(3).flatMap((_, i) => photo(i + 3)),
    { key: "spot", tone: "deep", eyebrow: e.spot, title: h.spot, href: "/retreats" },
    { key: "teach", tone: "sea", eyebrow: e.teach, title: h.teach, href: "/apply" },
  ];

  const film = houseFilms[0];
  const heads: Record<HouseSheet, Omit<Sheet, "id" | "paragraphs">> = {
    house: { tone: "glacier", eyebrow: e.house, title: h.house, more: { href: "/retreats", label: w.weekends[locale] } },
    base: { tone: "cream", eyebrow: w.baseEyebrow[locale], title: w.baseTitle[locale], more: { href: film.url, label: w.watch[locale], external: true } },
    sceptic: { tone: "navy", eyebrow: "2013", title: w.scepticTitle[locale] },
    study: { tone: "glacier", eyebrow: "2014", title: w.studyTitle[locale], more: { href: "/science#immune-response-2014", label: w.study[locale] } },
    vice: { tone: "deep", eyebrow: `${film.by} · ${film.year}`, title: film.title, more: { href: film.url, label: w.watch[locale], external: true } },
    peak: { tone: "ice", eyebrow: w.peakEyebrow[locale], title: w.peakTitle[locale], more: { href: snezkaWiki.en, label: "Read the original article", external: true } },
  };
  const sheets: Sheet[] = (Object.keys(heads) as HouseSheet[]).map((id) => ({
    id,
    ...heads[id],
    paragraphs: houseText[id].map((p) => p[locale] ?? p.en),
    sources: houseSources[id],
  }));

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
