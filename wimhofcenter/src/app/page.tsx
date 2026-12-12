import { Honeycomb, type Cell } from "@/components/honeycomb";
import { look, placesTextIn } from "@/components/weekends";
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

  // the next weekends you can still apply for (or join the waitlist of)
  const next = weekends.filter((w) => w.starts_on > today && (look(w) === "free" || look(w) === "waitlist")).slice(0, 3);
  const published = studies.filter((s) => s.kind !== "ongoing" && s.kind !== "measurement").length;
  const picked = homeStudies.map((slug) => studies.find((s) => s.slug === slug)).filter((s) => s !== undefined);

  // pictures of the house, between the words, once there are any (house.rooms in content/site.ts)
  const rooms = house.rooms.filter((r) => r.image);
  const photo = (k: number): Cell[] =>
    rooms[k] ? [{ key: `photo-${rooms[k].key}`, tone: "ice", image: rooms[k].image, label: rooms[k].alt, href: "/house" }] : [];

  const cells: Cell[] = [
    { key: "teach", tone: "sun", eyebrow: h.teach.eyebrow, title: h.teach.title, long: true, text: h.teach.text, href: "/apply" },
    { key: "spot", tone: "deep", eyebrow: h.spot.eyebrow, title: h.spot.title, long: true, text: h.spot.text, href: "/retreats" },
    { key: "house", tone: "glacier", eyebrow: t.place, title: h.house.title, long: true, text: h.house.text, href: "/house", image: house.heroImage },
    { key: "wim", tone: "sea", eyebrow: h.wim.eyebrow, title: h.wim.title, text: h.wim.text, href: "/science", image: site.wimPhoto },
    { key: "breath", tone: "deep", eyebrow: h.breath.eyebrow, title: h.breath.title, text: h.breath.text, href: "/science" },
    { key: "cold", tone: "glacier", eyebrow: h.cold.eyebrow, title: h.cold.title, text: h.cold.text, href: "/science" },
    { key: "commitment", tone: "sun", eyebrow: h.commitment.eyebrow, title: h.commitment.title, long: true, text: h.commitment.text, href: "/science" },
    ...photo(0),
    ...next.map<Cell>((w, i) => ({
      key: `weekend-${w.starts_on}`,
      tone: i % 2 ? "ice" : "cream",
      eyebrow: fill(h.weekend.eyebrow, { year: w.starts_on.slice(0, 4) }),
      title: weekendIn(w.starts_on, locale),
      text: placesTextIn(w, t.weekends),
      href: `/retreats/${w.slug}`,
    })),
    { key: "idea", tone: "cream", eyebrow: h.idea.eyebrow, title: h.idea.title, long: true, text: h.idea.text, href: "/retreats" },
    { key: "price", tone: "ice", eyebrow: h.price.eyebrow, title: moneyIn(price, locale), text: h.price.text, href: "/retreats" },
    ...photo(1),
    { key: "group", tone: "deep", eyebrow: h.group.eyebrow, title: h.group.title, text: h.group.text, href: "/retreats" },
    { key: "science", tone: "sun", eyebrow: h.science.eyebrow, title: fill(h.science.title, { n: published }), text: h.science.text, href: "/science" },
    ...picked.map<Cell>((s, i) => ({
      key: `study-${s.slug}`,
      tone: i % 2 ? "glacier" : "cream",
      eyebrow: `${s.year} · ${s.where}`,
      title: s.head[locale],
      long: true,
      href: `/science#${s.slug}`,
    })),
    ...photo(2),
    { key: "instructors", tone: "sea", eyebrow: h.instructors.eyebrow, title: h.instructors.title, long: true, text: h.instructors.text, href: "/instructors" },
    { key: "build", tone: "sun", eyebrow: h.build.eyebrow, title: h.build.title, long: true, text: h.build.text, href: "/build" },
    { key: "contact", tone: "deep", eyebrow: h.contact.eyebrow, title: h.contact.title, long: true, text: h.contact.text, href: "/contact" },
    {
      key: "foundation",
      tone: "cream",
      eyebrow: h.foundation.eyebrow,
      title: <span className="foundation block text-[0.62em] leading-[1.35]">{site.foundation}</span>,
      label: `${h.foundation.eyebrow} ${site.foundation}`,
    },
    { key: "account", tone: "ice", eyebrow: h.account.eyebrow, title: h.account.title, long: true, text: h.account.text, href: "/account" },
  ];

  return (
    <>
      <h1 className="sr-only">{h.title}</h1>
      <Honeycomb cells={cells} top="var(--head)" />
    </>
  );
}
