import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { houseFilms, houseWords } from "@/content/house";
import { waterfallPhotos, waterfallSources, waterfallText, type WaterfallSheet } from "@/content/waterfall";
import { getMessages } from "@/i18n/server";

export const metadata: Metadata = {
  title: "The magic waterfall",
  description: waterfallText.waterfall.paragraphs[0],
};

/**
 * The magic waterfall, as a honeycomb: what it is, ten metres of ice-cold water, the VICE film, and
 * the way back to the house and the weekends. Its pictures join as hexes that open large.
 */
export default async function WaterfallPage() {
  const { t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const film = houseFilms[0];
  const text = (id: WaterfallSheet) => waterfallText[id];
  const photos: Cell[] = waterfallPhotos.map((p) => ({ key: `photo-${p.key}`, tone: "ice", image: p.src, label: p.alt, credit: p.credit }));
  const photo = (i: number): Cell[] => (photos[i] ? [photos[i]] : []);

  const cells: Cell[] = [
    { key: "title", tone: "sea", eyebrow: text("waterfall").eyebrow, title: text("waterfall").title, long: true, h1: true, sheet: "waterfall" },
    ...photo(0),
    { key: "falls", tone: "glacier", eyebrow: text("falls").eyebrow, title: text("falls").title, sheet: "falls" },
    { key: "film", tone: "deep", eyebrow: houseWords.known.en, title: film.by, titleClass: "film-mark", sheet: "vice" },
    ...photo(1),
    { key: "cold", tone: "ice", eyebrow: text("cold").eyebrow, title: text("cold").title, sheet: "cold" },
    { key: "spot", tone: "sun", eyebrow: e.spot, title: h.spot, href: "/retreats" },
    ...photo(2),
    { key: "sleep", tone: "cream", eyebrow: e.sleep, title: h.sleep, long: true, href: "/retreats" },
    { key: "peak", tone: "glacier", eyebrow: e.peak, title: h.peak, href: "/house#peak" },
    ...photos.slice(3),
    { key: "house", tone: "deep", eyebrow: e.house, title: h.house, href: "/house" },
    { key: "wim", tone: "sun", eyebrow: h.wim.eyebrow, title: h.wim.title, href: "/wim" },
  ];

  const sheets: Sheet[] = [
    { id: "waterfall", tone: "sea", ...text("waterfall"), more: { href: "/retreats", label: h.spot }, sources: waterfallSources },
    { id: "falls", tone: "glacier", ...text("falls"), sources: waterfallSources },
    {
      id: "vice",
      tone: "deep",
      eyebrow: `${film.by} · ${film.year}`,
      title: film.title,
      paragraphs: [
        "In 2015 VICE came to Wim in Poland with a camera. Their film follows him and his group through the snow, up the mountain and into the ice-cold water of this waterfall.",
      ],
      more: { href: film.url, label: houseWords.watch.en, external: true },
    },
    { id: "cold", tone: "ice", ...text("cold"), more: { href: "/wim#safety", label: "Read the safety rules" } },
  ];

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
