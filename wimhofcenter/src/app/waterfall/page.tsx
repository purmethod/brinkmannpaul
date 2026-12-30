import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { PressTitle } from "@/components/press-marks";
import { houseFilms, houseWords } from "@/content/house";
import { picture } from "@/content/pictures";
import { waterfallPhotos, waterfallSources, waterfallText, type WaterfallSheet } from "@/content/waterfall";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  return { title: waterfallText.waterfall.title[locale], description: waterfallText.waterfall.paragraphs[0][locale] };
}

/**
 * The magic waterfall, as a honeycomb: what it is, ten metres of ice-cold water, the VICE film, and
 * the way back to the house and the weekends. Its pictures join as hexes that open large.
 */
export default async function WaterfallPage() {
  const { locale, t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const film = houseFilms[0];
  const text = (id: WaterfallSheet) => {
    const s = waterfallText[id];
    return { eyebrow: s.eyebrow[locale], title: s.title[locale], paragraphs: s.paragraphs.map((p) => p[locale]) };
  };
  const photos: Cell[] = waterfallPhotos.map((p) => ({ key: `photo-${p.key}`, image: p.src, label: p.alt, credit: p.credit }));
  const photo = (i: number): Cell[] => (photos[i] ? [photos[i]] : []);

  const cells: Cell[] = [
    { key: "title", eyebrow: text("waterfall").eyebrow, title: text("waterfall").title, long: true, h1: true, sheet: "waterfall" },
    ...photo(0),
    { key: "falls", eyebrow: text("falls").eyebrow, title: text("falls").title, sheet: "falls" },
    // until there are pictures of the falls: Paul's of the house in the ice and of Wim in it
    ...picture("ice", locale),
    { key: "film", eyebrow: houseWords.known[locale], title: <PressTitle by={film.by} />, titleClass: "film-mark", sheet: "vice" },
    ...photo(1),
    { key: "cold", eyebrow: text("cold").eyebrow, title: text("cold").title, sheet: "cold" },
    ...picture("pose", locale),
    { key: "spot", eyebrow: e.spot, title: h.spot, href: "/retreats" },
    ...photo(2),
    { key: "sleep", eyebrow: e.sleep, title: h.sleep, long: true, href: "/retreats" },
    { key: "peak", eyebrow: e.peak, title: h.peak, href: "/house#peak" },
    ...photos.slice(3),
    { key: "house", eyebrow: e.house, title: h.house, href: "/house" },
    ...picture("lane", locale),
    { key: "wim", eyebrow: h.wim.eyebrow, title: h.wim.title, href: "/wim" },
  ];

  const weekends = { href: "/retreats", label: h.spot };
  const sheets: Sheet[] = [
    { id: "waterfall", ...text("waterfall"), more: weekends, sources: waterfallSources },
    { id: "falls", ...text("falls"), more: weekends, sources: waterfallSources },
    {
      id: "vice",
      eyebrow: `${film.by} · ${film.year}`,
      title: film.title,
      paragraphs: [t.waterfallPage.film],
      more: { href: film.url, label: houseWords.watch[locale], external: true },
      then: weekends,
    },
    { id: "cold", ...text("cold"), more: { href: "/wim#safety", label: t.waterfallPage.safety }, then: weekends },
  ];

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)} sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
