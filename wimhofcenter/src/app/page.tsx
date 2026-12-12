import { Honeycomb, type Cell } from "@/components/honeycomb";
import { look } from "@/components/weekends";
import { house, site } from "@/content/site";
import { homeStudies, studies } from "@/content/science";
import { fill } from "@/i18n";
import { moneyIn, weekendIn } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { todayIso } from "@/lib/format";
import { getPrice, getWeekends } from "@/lib/queries";

export const revalidate = 60;

/**
 * The home page is a honeycomb: a calm field of hexagons, most of them empty. Here and there one
 * holds one thing (or a picture), all the same size; new things are simply more hexes. They appear
 * softly as you scroll, so the page is found out bit by bit.
 */
export default async function Home() {
  const today = todayIso();
  const [{ locale, t }, weekends, price] = await Promise.all([getMessages(), getWeekends(56), getPrice()]);
  const h = t.home;
  const e = h.tease;

  // the next weekends you can still apply for (or join the waitlist of)
  const next = weekends.filter((w) => w.starts_on > today && (look(w) === "free" || look(w) === "waitlist")).slice(0, 3);
  const published = studies.filter((s) => s.kind !== "ongoing" && s.kind !== "measurement").length;
  const picked = homeStudies.map((slug) => studies.find((s) => s.slug === slug)).filter((s) => s !== undefined);

  // pictures of the house, between the words, once there are any (house.rooms in content/site.ts)
  const rooms = house.rooms.filter((r) => r.image);
  const photo = (k: number): Cell[] =>
    rooms[k] ? [{ key: `photo-${rooms[k].key}`, tone: "ice", image: rooms[k].image, label: rooms[k].alt, href: "/house" }] : [];

  // less is more: one short line a hex; what lies behind it is found by opening it.
  // Wim first, top left; teaching below the house, at its lower left
  const cells: Cell[] = [
    { key: "wim", tone: "sun", eyebrow: h.wim.eyebrow, title: h.wim.title, href: "/wim", image: site.wimPhoto },
    { key: "spot", tone: "deep", eyebrow: e.spot, title: h.spot, href: "/retreats" },
    { key: "house", tone: "glacier", eyebrow: e.house, title: h.house, href: "/house", image: house.heroImage },
    { key: "teach", tone: "sea", eyebrow: e.teach, title: h.teach, href: "/apply" },
    { key: "sleep", tone: "cream", eyebrow: e.sleep, title: h.sleep, href: "/retreats" },
    { key: "breath", tone: "deep", eyebrow: e.breath, title: h.breath, href: "/science" },
    { key: "cold", tone: "glacier", eyebrow: e.cold, title: h.cold, href: "/science" },
    { key: "commitment", tone: "sun", eyebrow: e.commitment, title: h.commitment, href: "/science" },
    ...photo(0),
    ...next.map<Cell>((w, i) => ({
      key: `weekend-${w.starts_on}`,
      tone: i % 2 ? "ice" : "cream",
      eyebrow: h.weekend,
      title: weekendIn(w.starts_on, locale),
      href: `/retreats/${w.slug}`,
    })),
    { key: "price", tone: "ice", eyebrow: h.price, title: moneyIn(price, locale), href: "/retreats" },
    ...photo(1),
    { key: "group", tone: "deep", eyebrow: e.group, title: h.group, href: "/retreats" },
    { key: "science", tone: "sun", eyebrow: e.science, title: fill(h.science, { n: published }, locale), href: "/science" },
    ...picked.map<Cell>((s, i) => ({
      key: `study-${s.slug}`,
      tone: i % 2 ? "glacier" : "cream",
      eyebrow: s.year,
      title: s.head[locale],
      long: true,
      href: `/science#${s.slug}`,
    })),
    ...photo(2),
    { key: "instructors", tone: "sea", eyebrow: e.instructors, title: h.instructors, href: "/instructors" },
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
