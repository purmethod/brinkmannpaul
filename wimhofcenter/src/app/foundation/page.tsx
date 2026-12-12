import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { foundationMore, foundationSources, foundationText, fuggerTease, type FoundationKey } from "@/content/foundation";
import { studies } from "@/content/science";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.foundation, description: t.foundationPage.metaDescription };
}

/**
 * The foundation the house belongs to. Each hex is a teaser; opening it lays its text over the
 * page: what the foundation is, Wim's will set down for good, research with medicine, the aim to
 * heal, and what the body can do for itself. Paul's text, told out, every figure with its source.
 */
export default async function FoundationPage() {
  const { locale, t } = await getMessages();
  const f = t.foundationPage;
  const e = t.home.tease;
  const published = studies.filter((s) => s.kind !== "ongoing" && s.kind !== "measurement").length;
  const name = <span className="foundation">{t.foundation}</span>;

  const heads: Record<FoundationKey, { tone: Cell["tone"]; eyebrow: string; title: ReactNode }> = {
    about: { tone: "cream", eyebrow: t.home.foundation, title: name },
    will: { tone: "deep", eyebrow: f.tease.will, title: f.will.title },
    medicine: { tone: "glacier", eyebrow: f.tease.medicine, title: f.medicine.title },
    healing: { tone: "sun", eyebrow: f.tease.healing, title: f.healing.title },
    body: { tone: "sea", eyebrow: f.tease.body, title: f.body.title },
  };
  const teaser = (key: FoundationKey): Cell => ({ key, tone: heads[key].tone, eyebrow: heads[key].eyebrow, title: heads[key].title, sheet: key });

  const cells: Cell[] = [
    {
      ...teaser("about"),
      title: <span className="foundation block text-[0.62em] leading-[1.35]">{t.foundation}</span>,
      h1: true,
    },
    teaser("will"),
    teaser("medicine"),
    teaser("healing"),
    { key: "fugger", tone: "navy", eyebrow: fuggerTease.eyebrow[locale], title: fuggerTease.title[locale], sheet: "will" },
    teaser("body"),
    { key: "heart", tone: "ice", eyebrow: f.heart, title: "Wim Hof Center", href: "/house" },
    { key: "science", tone: "cream", eyebrow: e.science, title: fill(t.home.science, { n: published }, locale), href: "/science" },
    { key: "sleep", tone: "deep", eyebrow: e.sleep, title: t.home.sleep, long: true, href: "/retreats" },
  ];

  const sheets: Sheet[] = (Object.keys(heads) as FoundationKey[]).map((key) => {
    const more = foundationMore[key];
    return {
      id: key,
      tone: heads[key].tone,
      eyebrow: heads[key].eyebrow,
      title: heads[key].title,
      paragraphs: foundationText[key].map((p) => p[locale]),
      more: more ? { href: more.href, label: more.label[locale] } : undefined,
      sources: foundationSources[key],
    };
  });

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
