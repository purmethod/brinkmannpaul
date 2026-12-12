import type { Metadata } from "next";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { studies } from "@/content/science";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.foundation, description: t.foundationPage.metaDescription };
}

/**
 * The foundation the house belongs to: Wim Hof's will, set down for good; research with medicine,
 * not against it; and its heart, the house at the foot of Śnieżka. In Paul's words, nothing added.
 */
export default async function FoundationPage() {
  const { locale, t } = await getMessages();
  const f = t.foundationPage;
  const e = t.home.tease;
  const published = studies.filter((s) => s.kind !== "ongoing" && s.kind !== "measurement").length;
  const cells: Cell[] = [
    {
      key: "title",
      tone: "cream",
      eyebrow: t.home.foundation,
      title: <span className="foundation block text-[0.62em] leading-[1.35]">{t.foundation}</span>,
      label: `${t.home.foundation} ${t.foundation}`,
      h1: true,
    },
    { key: "will", tone: "deep", eyebrow: f.tease.will, title: f.will.title, text: f.will.text },
    { key: "medicine", tone: "glacier", eyebrow: f.tease.medicine, title: f.medicine.title, text: f.medicine.text },
    { key: "healing", tone: "sun", eyebrow: f.tease.healing, title: f.healing.title, text: f.healing.text },
    { key: "body", tone: "sea", eyebrow: f.tease.body, title: f.body.title, text: f.body.text },
    { key: "heart", tone: "ice", eyebrow: f.heart, title: "Wim Hof Center", href: "/house" },
    { key: "science", tone: "cream", eyebrow: e.science, title: fill(t.home.science, { n: published }, locale), href: "/science" },
    { key: "sleep", tone: "deep", eyebrow: e.sleep, title: t.home.sleep, long: true, href: "/retreats" },
  ];
  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <section className="wrap py-16 md:py-24">
        <div className="max-w-[62ch] space-y-6">
          {f.text.map((p, i) => (
            <p key={i} className={i === 0 ? "lede" : "text-[18px] leading-[1.65]"}>
              {p}
            </p>
          ))}
        </div>
      </section>
    </>
  );
}
