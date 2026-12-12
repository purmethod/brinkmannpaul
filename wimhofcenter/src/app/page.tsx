import { Honeycomb, type Cell } from "@/components/honeycomb";
import { house, site } from "@/content/site";
import { studies } from "@/content/science";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";

export const revalidate = 60;

/**
 * The home page is a honeycomb: a calm field of hexagons, most of them empty. Here and there one
 * holds one thing (or a picture), all the same size; new things are simply more hexes. The comb
 * grows hex by hex as you scroll, so the page is found out bit by bit.
 */
export default async function Home() {
  const { locale, t } = await getMessages();
  const h = t.home;
  const e = h.tease;
  const published = studies.filter((s) => s.kind !== "ongoing" && s.kind !== "measurement").length;

  // pictures of the house, between the words, once there are any (house.rooms in content/site.ts): each opens large
  const rooms = house.rooms.filter((r) => r.image);
  const photo = (k: number): Cell[] => (rooms[k] ? [{ key: `photo-${rooms[k].key}`, tone: "ice", image: rooms[k].image, label: rooms[k].alt }] : []);

  // the page sells nothing: it makes you want to be there. One short line a hex; no dates, no prices
  // (those wait on the weekends). Wim first, top left; teaching below the house, at its lower left;
  // "choose your weekend" now and then in between.
  const choose = (key: string, tone: Cell["tone"]): Cell => ({ key, tone, eyebrow: e.spot, title: h.spot, href: "/retreats" });
  const cells: Cell[] = [
    { key: "wim", tone: "sun", eyebrow: h.wim.eyebrow, title: h.wim.title, href: "/wim", image: site.wimPhoto },
    choose("spot", "deep"),
    { key: "house", tone: "glacier", eyebrow: e.house, title: h.house, href: "/house", image: house.heroImage },
    { key: "teach", tone: "sea", eyebrow: e.teach, title: h.teach, href: "/apply" },
    { key: "magic", tone: "cream", eyebrow: e.magic, title: h.magic, long: true, href: "/retreats" },
    { key: "breath", tone: "deep", eyebrow: e.breath, title: h.breath, href: "/science" },
    { key: "waterfall", tone: "sea", eyebrow: e.waterfall, title: h.waterfall, long: true, href: "/waterfall" },
    { key: "cold", tone: "glacier", eyebrow: e.cold, title: h.cold, href: "/science" },
    { key: "commitment", tone: "sun", eyebrow: e.commitment, title: h.commitment, href: "/science" },
    ...photo(0),
    { key: "sleep", tone: "cream", eyebrow: e.sleep, title: h.sleep, long: true, href: "/retreats" },
    { key: "peak", tone: "ice", eyebrow: e.peak, title: h.peak, href: "/house#peak" },
    { key: "group", tone: "deep", eyebrow: e.group, title: h.group, href: "/retreats" },
    ...photo(1),
    { key: "science", tone: "sun", eyebrow: e.science, title: fill(h.science, { n: published }, locale), href: "/science" },
    choose("spot-again", "glacier"),
    { key: "instructors", tone: "sea", eyebrow: e.instructors, title: h.instructors, href: "/instructors" },
    ...photo(2),
    { key: "build", tone: "sun", eyebrow: e.build, title: h.build, href: "/build" },
    { key: "contact", tone: "deep", eyebrow: e.contact, title: h.contact, href: "/contact" },
    {
      key: "foundation",
      tone: "cream",
      eyebrow: h.foundation,
      title: <span className="foundation block text-[0.62em] leading-[1.35]">{t.foundation}</span>,
      href: "/foundation",
    },
    { key: "account", tone: "ice", eyebrow: e.account, title: h.account, href: "/account" },
  ];

  return (
    <>
      <h1 className="sr-only">{h.title}</h1>
      <Honeycomb cells={cells} top="var(--head)" />
    </>
  );
}
