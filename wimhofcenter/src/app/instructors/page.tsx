import type { Metadata } from "next";
import { Sheets } from "@/components/hex-sheet";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { getMessages } from "@/i18n/server";
import { teaches } from "@/lib/db/views";
import { getInstructors } from "@/lib/queries";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.home.instructors, description: t.instructorsPage.metaDescription };
}

const TONES: Cell["tone"][] = ["cream", "glacier", "ice", "sun"];

/**
 * The instructors of the house, as a honeycomb: one hex for each (their photo if they have one),
 * and between them the way to teach here, and to come.
 */
export default async function InstructorsPage() {
  const { t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const g = t.instructorsPage;
  const instructors = await getInstructors();

  const people: Cell[] = instructors.length
    ? instructors.map((i, n) => ({
        key: i.slug,
        tone: TONES[n % TONES.length],
        eyebrow: i.country || e.instructors,
        title: i.display_name,
        long: i.display_name.length > 12,
        text: teaches(i, g.yoga),
        image: i.photo,
        href: `/instructors/${i.slug}`,
      }))
    : [{ key: "none", tone: "cream", eyebrow: e.instructors, title: g.chosen, text: g.none, href: "/apply" }];

  const cells: Cell[] = [
    { key: "title", tone: "sea", eyebrow: e.instructors, title: h.instructors, h1: true, sheet: "about" },
    ...people.slice(0, 3),
    { key: "teach", tone: "deep", eyebrow: e.teach, title: h.teach, href: "/apply" },
    ...people.slice(3),
    { key: "sleep", tone: "sun", eyebrow: e.sleep, title: h.sleep, href: "/retreats" },
    { key: "spot", tone: "glacier", eyebrow: e.spot, title: h.spot, href: "/retreats" },
  ];

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets
        close={t.sheet.close}
        sourcesLabel={t.sheet.sources}
        sheets={[{ id: "about", tone: "sea", eyebrow: e.instructors, title: h.instructors, paragraphs: g.about, more: { href: "/apply", label: g.teachHere } }]}
      />
    </>
  );
}
