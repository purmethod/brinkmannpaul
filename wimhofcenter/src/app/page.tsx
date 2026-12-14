import { film, picture } from "@/content/pictures";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { BETWEEN_SHEET, Honeycomb, type Between, type BetweenTint, type Cell } from "@/components/honeycomb";
import { liveLabels } from "@/content/live";
import { menLabels } from "@/content/men";
import { house, site } from "@/content/site";
import { studies } from "@/content/science";
import { SYMPTOMS, say, symptomText } from "@/content/symptoms";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";
import { getPlaces } from "@/lib/queries";

export const revalidate = 60;

/**
 * The home page is a honeycomb: a calm field of hexagons, most of them empty. Here and there one
 * holds one thing (or a picture), all the same size; new things are simply more hexes. The comb
 * grows hex by hex as you scroll, so the page is found out bit by bit.
 */
export default async function Home() {
  const [{ locale, t }, places] = await Promise.all([getMessages(), getPlaces()]);
  const h = t.home;
  const e = h.tease;
  const published = studies.filter((s) => s.kind !== "ongoing" && s.kind !== "measurement").length;

  // Paul's pictures of the house, scattered between the words: the hex shows the small one, it opens large as a
  // hexagon; no words with it, only a name for those who cannot see it
  const photo = (key: string): Cell[] => picture(key, locale);

  // the page sells nothing: it makes you want to be there. One short line a hex; no dates, no prices
  // (those wait on the weekends). Wim first, top left; teaching below the house, at its lower left;
  // "choose your weekend" now and then in between.
  const choose = (key: string): Cell => ({ key, eyebrow: e.spot, title: h.spot, href: "/retreats" });
  const cells: Cell[] = [
    // Paul: About Wim Hof in the colour of the fourth pillar, the microbiome
    { key: "wim", eyebrow: h.wim.eyebrow, title: h.wim.title, href: "/wim", image: site.wimPhoto, like: "microbiome" },
    // Paul: the first "choose your weekend" in orange, the house in cream
    { ...choose("spot"), tone: "sun" },
    // Paul: the pictures higher up and all over, one after almost every hex; the wood (the carved figures, the
    // wooden sun, the table) in the first part, Wim on the ice and in the snow between them and further down
    // Paul: a spot in the house for a month or longer, right above the first picture, the carved Viking
    { key: "live", eyebrow: liveLabels.homeEyebrow[locale], title: liveLabels.homeTitle[locale], href: "/live", wrap: true },
    ...photo("carving"),
    { key: "house", eyebrow: e.house, title: h.house, href: "/house", image: house.heroImage, tone: "cream" },
    // Paul: the foundation by its name alone, up among the first hexes, in the empty comb right below "choose your weekend"
    { key: "foundation", title: <span className="foundation block text-[0.62em] leading-[1.35]">{t.foundation}</span>, href: "/foundation", gap: "spot" },
    // Paul: his film of Wim in the snow at the house, slow, over and over
    ...film("splits", locale),
    { key: "teach", eyebrow: e.selected, title: h.teach, href: "/apply", wrap: true },
    ...photo("table"),
    { key: "magic", eyebrow: e.magic, title: h.magic, long: true, href: "/retreats" },
    ...photo("sun"),
    // the four pillars, one after the other, as one piece of comb; breath in the waterfall's sun
    { key: "breath", eyebrow: e.breath, title: h.breath, href: "/science", tone: "sun" },
    { key: "cold", eyebrow: e.cold, title: h.cold, href: "/science", join: true },
    { key: "commitment", eyebrow: e.commitment, title: h.commitment, href: "/science", join: true },
    { key: "microbiome", eyebrow: e.microbiome, title: h.microbiome, href: "/microbiome", join: true },
    ...photo("totem"),
    { key: "waterfall", eyebrow: e.waterfall, title: h.waterfall, long: true, href: "/waterfall", tone: "sun" },
    ...photo("stance"),
    // Paul: the retreats for men only, their own comb: from boy to man
    { key: "men", eyebrow: menLabels.homeEyebrow[locale], title: menLabels.homeTitle[locale], href: "/men", wrap: true },
    { key: "sleep", eyebrow: e.sleep, title: h.sleep, long: true, href: "/retreats" },
    ...photo("lotus"),
    // Paul: more hexes for living in the house, spread over the page, each straight to the booking
    { key: "live-timeout", eyebrow: liveLabels.timeoutEyebrow[locale], title: liveLabels.timeoutTitle[locale], href: "/live#spot", wrap: true },
    { key: "peak", eyebrow: e.peak, title: h.peak, href: "/house#peak" },
    ...photo("summit"),
    { key: "group", eyebrow: e.group, title: fill(h.group, { places }, locale), href: "/retreats" },
    ...photo("gaze"),
    { key: "science", eyebrow: e.science, title: fill(h.science, { n: published }, locale), href: "/science" },
    ...photo("frost"),
    choose("spot-again"),
    ...photo("profile"),
    { key: "live-wim", eyebrow: liveLabels.spot[locale], title: liveLabels.wimTitle[locale], href: "/live#spot", wrap: true },
    { key: "instructors", eyebrow: e.instructors, title: h.instructors, href: "/instructors" },
    ...photo("block"),
    { key: "build", eyebrow: e.build, title: h.build, href: "/build" },
    ...photo("pose"),
    { key: "contact", eyebrow: e.contact, title: h.contact, href: "/contact" },
    { key: "account", eyebrow: e.account, title: h.account, href: "/account" },
  ];

  // between the cells, faintly coloured: what someone may feel, as a question; each opens what research found.
  // Paul: not at the start; from below the middle of the page down to the account (the comb places them, honeycomb.tsx)
  const TINTS: BetweenTint[] = ["sun", "glacier", "sea"];
  const between: Between[] = SYMPTOMS.map((id, j) => ({ key: id, title: say(symptomText[id].question, locale), sheet: `ask-${id}`, tint: TINTS[j % TINTS.length] }));
  const sheets: Sheet[] = between.map((b) => {
    const s = symptomText[b.key as (typeof SYMPTOMS)[number]];
    return {
      id: b.sheet,
      eyebrow: say(s.eyebrow, locale),
      title: say(s.question, locale),
      paragraphs: s.paragraphs.map((p) => say(p, locale)),
      sources: s.sources,
      // Paul: the dating question leads to the retreats for men only
      more: b.key === "dating" ? { href: "/men", label: menLabels.retreats[locale] } : { href: "/retreats", label: h.spot },
    };
  });

  return (
    <>
      <h1 className="sr-only">{h.title}</h1>
      <Honeycomb cells={cells} between={between} top="var(--head)" />
      <Sheets tones={Object.fromEntries(between.map((b) => [b.sheet, BETWEEN_SHEET[b.tint]]))} sheets={sheets} close={t.sheet.close} sourcesLabel={t.sheet.sources} />
    </>
  );
}
