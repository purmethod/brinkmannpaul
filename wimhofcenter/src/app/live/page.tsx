import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { LIVE_PRICE_CENTS, liveLabels, liveText, type LiveSheet } from "@/content/live";
import { picture } from "@/content/pictures";
import { getViewer } from "@/lib/auth";
import { todayIso } from "@/lib/format";
import { monthNames, moneyIn } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { arrivalMonths } from "./months";
import { SpotForm } from "./spot-form";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  const price = moneyIn(LIVE_PRICE_CENTS, locale);
  return { title: liveLabels.metaTitle[locale], description: liveLabels.metaDescription[locale].replace("{price}", price) };
}

/**
 * Live in the house (Paul): a spot in Wim Hof's original house, a month at least. A honeycomb whose
 * hexes open Paul's words; every sheet leads to the request below, which reaches the house.
 */
export default async function LivePage() {
  const [viewer, { locale, t }] = await Promise.all([getViewer(), getMessages()]);
  const h = t.home;
  const e = h.tease;
  const price = moneyIn(LIVE_PRICE_CENTS, locale);
  const put = (s: string) => s.replace("{price}", price);
  const spot = liveLabels.spot[locale];
  const hex = (id: LiveSheet, extra: Partial<Cell> = {}): Cell => {
    const s = liveText[id];
    return { key: id, eyebrow: put(s.eyebrow[locale]), title: s.title[locale], sheet: id, ...extra };
  };

  const cells: Cell[] = [
    hex("live", { h1: true }),
    hex("month"),
    ...picture("room", locale),
    hex("all"),
    { key: "waterfall", eyebrow: e.waterfall, title: h.waterfall, long: true, href: "/waterfall" },
    ...picture("garden", locale),
    hex("give"),
    hex("pause"),
    ...picture("lane", locale),
    { key: "spot", eyebrow: put(liveLabels.perMonth[locale]), title: spot, href: "#spot" },
    { key: "house", eyebrow: e.house, title: h.house, href: "/house" },
  ];

  const sheets: Sheet[] = (Object.keys(liveText) as LiveSheet[]).map((id) => {
    const { eyebrow, title, paragraphs } = liveText[id];
    return { id, eyebrow: put(eyebrow[locale]), title: title[locale], paragraphs: paragraphs.map((p) => put(p[locale])), sources: [], more: { href: "#spot", label: spot } };
  });

  const names = monthNames(locale);
  const months = arrivalMonths(todayIso()).map((value) => {
    const [y, m] = value.split("-").map(Number);
    return { value, label: `${names[m - 1]} ${y}` };
  });

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)} sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
      <section id="spot" className="wrap grid scroll-mt-28 gap-14 pb-24 pt-20 md:grid-cols-12">
        <div className="room min-w-0 md:col-span-6">
          <p className="eyebrow mb-6 text-mute">{put(liveLabels.perMonth[locale])}</p>
          <h2 className="headline">{spot}</h2>
          <p className="mt-6 max-w-[36ch] text-[18px] text-mute">{liveLabels.formLede[locale]}</p>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <SpotForm
            email={viewer?.email ?? null}
            defaultName={viewer?.fullName ?? ""}
            months={months}
            words={{
              name: t.form.name,
              email: t.form.email,
              arrival: liveLabels.arrival[locale],
              note: liveLabels.note[locale],
              send: spot,
              sending: t.form.sending,
              thanks: liveLabels.thanks[locale],
              thanksText: liveLabels.thanksText[locale],
            }}
          />
        </div>
      </section>
    </>
  );
}
