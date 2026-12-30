import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { microbiomeText, type MicrobiomeSheet } from "@/content/microbiome";
import { picture } from "@/content/pictures";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.microbiomePage.metaTitle, description: t.microbiomePage.metaDescription };
}

/**
 * The fourth pillar, as a honeycomb: each hex opens what research found, with its papers. Between
 * them the other three pillars, so the comb shows all four, and the way to the weekends.
 */
export default async function MicrobiomePage() {
  const { locale, t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const hex = (id: MicrobiomeSheet, extra: Partial<Cell> = {}): Cell => {
    const s = microbiomeText[id];
    return { key: id, eyebrow: s.eyebrow[locale], title: s.title[locale], long: s.long, sheet: id, ...extra };
  };

  const cells: Cell[] = [
    hex("pillar", { h1: true }),
    hex("brain"),
    hex("birth"),
    { key: "breath", eyebrow: e.breath, title: h.breath, href: "/science" },
    hex("mood"),
    hex("day"),
    { key: "cold-pillar", eyebrow: e.cold, title: h.cold, href: "/science" },
    hex("lining"),
    hex("feed"),
    ...picture("table", locale),
    { key: "commitment", eyebrow: e.commitment, title: h.commitment, href: "/science" },
    hex("fast"),
    hex("cold"),
    ...picture("frost", locale),
    hex("stress"),
    { key: "spot", eyebrow: e.spot, title: h.spot, long: true, href: "/retreats" },
    { key: "house", eyebrow: e.house, title: h.house, href: "/house" },
  ];

  const sheets: Sheet[] = (Object.keys(microbiomeText) as MicrobiomeSheet[]).map((id) => {
    const { eyebrow, title, paragraphs, sources } = microbiomeText[id];
    const weekends = { href: "/retreats", label: h.spot };
    const ways: Pick<Sheet, "more" | "then"> = id === "pillar" ? { more: weekends } : { more: { href: sources[0].href, label: t.microbiomePage.study, external: true }, then: weekends };
    return { id, eyebrow: eyebrow[locale], title: title[locale], paragraphs: paragraphs.map((p) => p[locale]), sources, ...ways };
  });

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)} sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
