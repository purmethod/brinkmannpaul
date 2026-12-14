import { picture } from "@/content/pictures";
import type { Metadata } from "next";
import { Sheets } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { getMessages } from "@/i18n/server";
import { teaches } from "@/lib/db/views";
import { getInstructors } from "@/lib/queries";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.home.selected, description: t.instructorsPage.metaDescription };
}

/** Until three instructors have a profile, places for them: each opens what will stand there. */
const PLACES = 3;
const SOON_IMAGE = "/media/instructor-soon.svg";

/**
 * The instructors of the house, as a honeycomb: one hex for each, that opens their profile (their
 * photo if they have one), and between them the way to teach here, and to come.
 */
export default async function InstructorsPage() {
  const { locale, t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const g = t.instructorsPage;
  const instructors = await getInstructors();

  const people: Cell[] = [
    ...instructors.map((i) => ({
      key: i.slug,
      eyebrow: i.country || g.soonEyebrow,
      title: i.display_name,
      long: i.display_name.length > 12,
      text: teaches(i, g.yoga),
      image: i.photo,
      href: `/instructors/${i.slug}`,
    })),
    ...Array.from({ length: Math.max(0, PLACES - instructors.length) }, (_, n) => ({
      key: `soon-${n + 1}`,
      eyebrow: g.soonEyebrow,
      title: g.soon,
      image: SOON_IMAGE,
      sheet: "soon",
    })),
  ];

  const cells: Cell[] = [
    { key: "title", eyebrow: e.instructors, title: h.selected, h1: true, sheet: "about" },
    ...people.slice(0, 3),
    { key: "teach", eyebrow: e.teach, title: h.teach, href: "/apply", wrap: true },
    ...picture("pose", locale),
    ...people.slice(3),
    { key: "sleep", eyebrow: e.sleep, title: h.sleep, href: "/retreats" },
    // the table they teach at; after a hex that is always there, so never beside the picture above
    ...picture("table", locale),
    { key: "spot", eyebrow: e.spot, title: h.spot, href: "/retreats" },
  ];

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)}
        close={t.sheet.close}
        sourcesLabel={t.sheet.sources}
        sheets={[
          { id: "about", eyebrow: e.instructors, title: h.selected, paragraphs: g.about, more: { href: "/apply", label: g.teachHere } },
          { id: "soon", eyebrow: g.soonEyebrow, title: g.soon, paragraphs: g.soonText, more: { href: "/apply", label: h.teach } },
        ]}
      />
    </>
  );
}
