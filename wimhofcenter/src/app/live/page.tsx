import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { liveLabels, liveText, type LiveSheet } from "@/content/live";
import { picture } from "@/content/pictures";
import { getViewer } from "@/lib/auth";
import { STAY_BEDS, STAY_MONTH_CENTS, STAY_MONTHS_MAX } from "@/lib/db/types";
import { stayArrivals } from "@/lib/db/rules";
import { stripeReady } from "@/lib/stripe";
import { moneyIn } from "@/i18n/format";
import { fill } from "@/i18n/fill";
import { FORMAT_TAG } from "@/i18n/locales";
import { getMessages } from "@/i18n/server";
import { StayForm } from "./stay-form";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  const price = moneyIn(STAY_MONTH_CENTS, locale);
  return { title: liveLabels.metaTitle[locale], description: liveLabels.metaDescription[locale].replace("{price}", price) };
}

/**
 * Live in the house (Paul): a spot in Wim Hof's original house, a month at least. A honeycomb whose
 * hexes open Paul's words; every sheet leads to the form below: from when to when, then pay on Stripe.
 */
export default async function LivePage() {
  const [viewer, { locale, t }] = await Promise.all([getViewer(), getMessages()]);
  const h = t.home;
  const e = h.tease;
  const price = moneyIn(STAY_MONTH_CENTS, locale);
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
    const text = paragraphs.map((p) => put(p[locale]));
    // the month: how many spots there are, from the number the booking counts with
    if (id === "month") text.push(fill(liveLabels.spotsLine[locale], { n: STAY_BEDS }, locale));
    return { id, eyebrow: put(eyebrow[locale]), title: title[locale], paragraphs: text, sources: [], more: { href: "#spot", label: spot } };
  });

  // arrive any day from tomorrow to a year ahead; first of next month unless that is too soon
  const { first, last } = stayArrivals(new Date().toISOString());
  const [y, m] = first.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const start = first.endsWith("-01") ? first : next;
  const months = Array.from({ length: STAY_MONTHS_MAX }, (_, i) => ({
    value: i + 1,
    label: fill(liveLabels.monthsN[locale], { n: i + 1 }, locale),
    total: moneyIn((i + 1) * STAY_MONTH_CENTS, locale),
  }));
  const pay = stripeReady();

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)} sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
      <section id="spot" className="wrap grid scroll-mt-28 gap-14 pb-24 pt-20 md:grid-cols-12">
        <div className="room min-w-0 md:col-span-6">
          <p className="eyebrow mb-6 text-mute">{put(liveLabels.perMonth[locale])}</p>
          <h2 className="headline">{spot}</h2>
          <p className="mt-6 max-w-[36ch] text-[18px] text-mute">{(pay ? liveLabels.payLede : liveLabels.askLede)[locale]}</p>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <StayForm
            email={viewer?.email ?? null}
            defaultName={viewer?.fullName ?? ""}
            first={first}
            last={last}
            start={start}
            months={months}
            dateTag={locale === "en" ? "en-GB" : FORMAT_TAG[locale]}
            words={{
              name: t.form.name,
              email: t.form.email,
              arrival: liveLabels.arrival[locale],
              departure: liveLabels.departure[locale],
              range: liveLabels.range[locale],
              submit: pay ? liveLabels.pay[locale] : spot,
              submitting: pay ? liveLabels.paying[locale] : t.form.sending,
              note: pay ? liveLabels.stripeNote[locale] : null,
              thanks: liveLabels.thanks[locale],
              thanksText: liveLabels.thanksText[locale],
            }}
          />
        </div>
      </section>
    </>
  );
}
