import { picture } from "@/content/pictures";
import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { PressTitle } from "@/components/press-marks";
import { CARNEY_ICEMAN, houseFilms, houseSources, houseText, houseWords as w, type HouseSheet } from "@/content/house";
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
 * About the house, as a honeycomb: first what it is (12 places, Thursday to Sunday, who leads
 * it, known from VICE), and in between its story, each part a hex that opens its text.
 * Paul's pictures of the house sit between them, one after every two or three hexes that open (content/house.ts):
 * first the details (the carved faces, the wooden sun, the ice), then the room, the building itself last.
 */
export default async function HousePage() {
  const { locale, t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const beds = await getBeds();
  // a picture of the house by its name: the hex shows the small one, it opens large as a hexagon; no words with it
  const photo = (key: string): Cell[] => picture(key, locale);
  // a film opens its teaser first; from there, the film itself
  // known from VICE: its own mark, and its name for those who hear the page
  const films: Cell[] = houseFilms.map((f) => ({
    key: `film-${f.key}`,
    eyebrow: w.known[locale],
    title: <PressTitle by={f.by} />,
    titleClass: "film-mark",
    sheet: f.key,
  }));

  const cells: Cell[] = [
    { key: "title", eyebrow: e.house, title: h.house, h1: true, sheet: "house", image: house.heroImage },
    ...films,
    ...photo("profile"),
    { key: "places", eyebrow: e.group, title: fill(t.weekends.places, { n: placesFor(beds) }, locale), href: "/retreats" },
    ...photo("stance"),
    { key: "base", eyebrow: w.baseEyebrow[locale], title: w.baseTitle[locale], sheet: "base" },
    ...photo("sun"),
    { key: "days", eyebrow: w.daysEyebrow[locale], title: w.daysTitle[locale], long: true, href: "/retreats" },
    { key: "sceptic", eyebrow: "2013", title: w.scepticTitle[locale], sheet: "sceptic" },
    ...photo("carving"),
    { key: "team", eyebrow: e.instructors, title: w.team[locale], href: "/instructors" },
    ...photo("summit"),
    { key: "study", eyebrow: "2014", title: w.studyTitle[locale], long: true, sheet: "study" },
    ...photo("totem"),
    { key: "sleep", eyebrow: e.sleep, title: h.sleep, long: true, href: "/retreats" },
    ...photo("ice"),
    { key: "peak", eyebrow: w.peakEyebrow[locale], title: w.peakTitle[locale], long: true, sheet: "peak" },
    ...photo("room"),
    { key: "waterfall", eyebrow: t.home.tease.waterfall, title: t.home.waterfall, long: true, href: "/waterfall" },
    ...photo("table"),
    { key: "foundation", title: <span className="foundation block text-[0.62em] leading-[1.35]">{t.foundation}</span>, href: "/foundation" },
    ...photo("garden"),
    { key: "spot", eyebrow: e.spot, title: h.spot, href: "/retreats" },
    ...photo("lane"),
    { key: "teach", eyebrow: e.selected, title: h.teach, href: "/apply", wrap: true },
  ];

  const film = houseFilms[0];
  const weekends = { href: "/retreats", label: h.spot };
  const heads: Record<HouseSheet, Omit<Sheet, "id" | "paragraphs">> = {
    house: { eyebrow: e.house, title: h.house, more: { href: "/retreats", label: w.weekends[locale] } },
    base: { eyebrow: w.baseEyebrow[locale], title: w.baseTitle[locale], more: { href: film.url, label: w.watch[locale], external: true }, then: weekends },
    sceptic: { eyebrow: "2013", title: w.scepticTitle[locale], more: weekends },
    study: { eyebrow: "2014", title: w.studyTitle[locale], more: { href: "/science#immune-response-2014", label: w.study[locale] }, then: weekends },
    vice: { eyebrow: `${film.by} · ${film.year}`, title: film.title, more: { href: film.url, label: w.watch[locale], external: true }, then: weekends },
    peak: { eyebrow: w.peakEyebrow[locale], title: w.peakTitle[locale], more: { href: CARNEY_ICEMAN, label: w.story[locale], external: true }, then: weekends },
  };
  const sheets: Sheet[] = (Object.keys(heads) as HouseSheet[]).map((id) => ({
    id,
    ...heads[id],
    paragraphs: houseText[id].map((p) => fill(p[locale], { places: placesFor(beds) }, locale)),
    sources: houseSources[id],
  }));

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)} sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
