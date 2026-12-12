import type { Metadata } from "next";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { site } from "@/content/site";
import { studies } from "@/content/science";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.wim.metaTitle, description: t.wim.metaDescription };
}

/** the studies that tested Wim himself, and the people he trained */
const TESTED = ["case-study-2012", "immune-response-2014", "kilimanjaro-2014"];

/**
 * Wim Hof, the Iceman: a few hexes to find out about him, the method's three pillars, the studies
 * that put him to the test (each one leads to its paper), and the house where it all began.
 * Only what is known and shown: the studies are those on /science, in the same words.
 */
export default async function WimPage() {
  const { locale, t } = await getMessages();
  const w = t.wim;
  const tested = TESTED.map((slug) => studies.find((s) => s.slug === slug)).filter((s) => s !== undefined);
  const cells: Cell[] = [
    { key: "title", tone: "deep", eyebrow: w.eyebrow, title: w.title, long: true, h1: true, image: site.wimPhoto },
    { key: "born", tone: "cream", title: w.born, long: true },
    { key: "breath", tone: "sea", title: w.breath.title, text: w.breath.text },
    { key: "cold", tone: "glacier", title: w.cold.title, text: w.cold.text },
    { key: "commitment", tone: "sun", title: w.commitment.title, text: w.commitment.text },
    ...tested.map<Cell>((s, i) => ({
      key: s.slug,
      tone: i % 2 ? "ice" : "cream",
      eyebrow: s.year,
      title: s.head[locale],
      long: true,
      href: `/science#${s.slug}`,
    })),
    { key: "began", tone: "deep", title: w.began, long: true, href: "/house" },
    { key: "spot", tone: "sun", title: t.home.spot, long: true, href: "/retreats" },
  ];
  return <Honeycomb cells={cells} top="var(--head)" />;
}
