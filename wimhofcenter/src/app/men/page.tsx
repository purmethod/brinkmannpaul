import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { menLabels, menText, type MenSheet } from "@/content/men";
import { picture } from "@/content/pictures";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  return { title: menLabels.metaTitle[locale], description: menLabels.metaDescription[locale] };
}

/**
 * Men only: the retreats for men only, as their own honeycomb. Every hex opens its sheet; every
 * sheet leads to the same place, a question for the next retreat. Between them the pictures of the
 * house, and the way to the weekends.
 */
export default async function MenPage() {
  const { locale, t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const ask = menLabels.ask[locale];
  const hex = (id: MenSheet, extra: Partial<Cell> = {}): Cell => {
    const s = menText[id];
    return { key: id, eyebrow: s.eyebrow[locale], title: s.title[locale], long: s.long, sheet: id, ...extra };
  };

  const cells: Cell[] = [
    hex("men", { h1: true }),
    hex("boy"),
    hex("core"),
    ...picture("carving", locale),
    hex("promise"),
    hex("testosterone"),
    ...picture("ice", locale),
    hex("food"),
    hex("women"),
    hex("mission"),
    ...picture("totem", locale),
    hex("family"),
    hex("boundaries"),
    { key: "instructors", eyebrow: e.instructors, title: h.instructors, href: "/instructors" },
    { key: "ask", eyebrow: menLabels.next[locale], title: h.contact, href: "/contact" },
    { key: "spot", eyebrow: e.spot, title: h.spot, long: true, href: "/retreats" },
    { key: "house", eyebrow: e.house, title: h.house, href: "/house" },
  ];

  const sheets: Sheet[] = (Object.keys(menText) as MenSheet[]).map((id) => {
    const { eyebrow, title, paragraphs, sources } = menText[id];
    return { id, eyebrow: eyebrow[locale], title: title[locale], paragraphs: paragraphs.map((p) => p[locale]), sources, more: { href: "/contact", label: ask } };
  });

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)} sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
