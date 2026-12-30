import { picture } from "@/content/pictures";
import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, sheetTones, type Cell } from "@/components/honeycomb";
import { studies } from "@/content/science";
import { PressTitle } from "@/components/press-marks";
import { houseWords } from "@/content/house";
import { bornText, knownFrom, life, lifeSheets, lifeSources, safety, safetySheet, wimPhotos } from "@/content/wim";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.wim.metaTitle, description: t.wim.metaDescription };
}

/** the studies that tested Wim himself, and the people he trained */
const TESTED = ["immune-response-2014", "kilimanjaro-2014"];

/**
 * Wim Hof, the Iceman: his life hex by hex, the records, the studies that put him to the test, and
 * again and again the house where it all began, to sleep in. Only what the sources agree on
 * (content/wim.ts); the photos have a free licence and their credit below.
 */
export default async function WimPage() {
  const { locale, t } = await getMessages();
  const w = t.wim;
  const e = t.home.tease;
  const photos = wimPhotos.filter((p) => p.src);
  const portrait = photos.find((p) => p.key === "portrait-2019")?.src ?? null;
  const photo = (key: string): Cell[] => {
    const p = photos.find((x) => x.key === key);
    return p ? [{ key: `photo-${p.key}`, image: p.src, label: p.alt[locale], credit: `${p.author}, ${p.license}` }] : [];
  };
  // Paul's pictures of Wim, between the steps of his life
  const shot = (key: string): Cell[] => picture(key, locale);
  let n = 0;
  const sleep = (): Cell => ({ key: `sleep-${++n}`, eyebrow: e.sleep, title: t.home.sleep, long: true, href: "/retreats" });
  // every hex of his life opens its story first; from there, the original article, the film, the book
  const sheets: Sheet[] = [];
  // the quiet way to the house under every story, except where he loses his wife
  const weekends = { href: "/retreats", label: t.home.spot };
  const told = (id: string, eyebrow: Sheet["eyebrow"], title: Sheet["title"]) => {
    const s = lifeSheets[id];
    if (s) sheets.push({ id, eyebrow, title, paragraphs: s.paragraphs.map((p) => p[locale]), more: s.more && { ...s.more, label: s.more.label[locale] }, then: id === "grief" ? undefined : weekends, sources: s.sources });
    return s ? id : undefined;
  };
  const step = (key: string): Cell => {
    const s = life.find((x) => x.key === key)!;
    const when = typeof s.when === "string" ? s.when : s.when[locale];
    return { key: s.key, eyebrow: when, title: s.title[locale], text: s.text[locale], sheet: told(s.key, when, s.title[locale]) };
  };
  const study = (slug: string): Cell[] => {
    const s = studies.find((x) => x.slug === slug);
    return s ? [{ key: s.slug, eyebrow: s.year, title: s.head[locale], long: true, href: `/science#${s.slug}` }] : [];
  };

  const story: Cell[] = [
    { key: "title", eyebrow: w.eyebrow, title: w.title, long: true, h1: true, image: portrait, sheet: told("wim", w.eyebrow, "Wim Hof") },
    { key: "born", eyebrow: e.born, title: w.born, text: bornText[locale], long: true, sheet: told("born", e.born, w.born) },
    step("seventeen"),
    ...shot("pose"),
    step("grief"),
    step("under-ice"),
    ...shot("lotus"),
    sleep(),
    step("half-marathon"),
    step("everest"),
    ...shot("frost"),
    ...photo("ice-2007"),
    step("arctic-marathon"),
    step("ice"),
    ...shot("block"),
    sleep(),
    step("namib"),
    // the newspaper page of that week, framed on the wall of the house
    ...shot("paper"),
    step("lab"),
    ...study(TESTED[0]),
    ...study(TESTED[1]),
    ...shot("summit"),
    sleep(),
    step("film"),
    ...photo("amsterdam-2015"),
    step("book"),
  ];
  // known from: each big name after the part of his life it belongs to, its own mark, a teaser first
  for (const k of knownFrom) {
    const at = story.findIndex((c) => c.key === k.after);
    const cell: Cell = { key: `known-${k.key}`, eyebrow: houseWords.known[locale], title: <PressTitle by={k.by} />, titleClass: "film-mark", sheet: `known-${k.key}` };
    story.splice(at < 0 ? story.length : at + 1, 0, cell);
    sheets.push({ id: `known-${k.key}`, eyebrow: k.when, title: typeof k.title === "string" ? k.title : k.title[locale], paragraphs: k.paragraphs.map((p) => p[locale]), more: { ...k.more, label: k.more.label[locale] }, then: weekends });
  }

  const cells: Cell[] = [
    ...story,
    { key: "breath", eyebrow: e.breath, title: w.breath.title, text: w.breath.text, href: "/science" },
    { key: "cold", eyebrow: e.cold, title: w.cold.title, text: w.cold.text, href: "/science" },
    { key: "commitment", eyebrow: e.commitment, title: w.commitment.title, text: w.commitment.text, href: "/retreats" },
    { key: "microbiome", eyebrow: e.microbiome, title: w.microbiome.title, text: w.microbiome.text, href: "/microbiome" },
    { key: "safety", eyebrow: e.safety, title: safety.title[locale], text: safety.text[locale], sheet: "safety" },
    { key: "began", eyebrow: e.began, title: w.began, long: true, href: "/house" },
    { key: "spot", eyebrow: e.spot, title: t.home.spot, long: true, href: "/retreats" },
  ];

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets tones={sheetTones(cells)}
        close={t.sheet.close}
        sourcesLabel={t.sheet.sources}
        sheets={[...sheets, { id: "safety", eyebrow: e.safety, title: safety.title[locale], paragraphs: safetySheet.map((p) => p[locale]) }]}
      />
      <section className="wrap pb-20 pt-12 text-[14px] text-mute">
        <p>
          <span className="eyebrow me-3 text-ink">{w.sources}</span>
          {lifeSources.map((s, i) => (
            <span key={s.url}>
              {i ? " · " : ""}
              <a className="link" href={s.url} target="_blank" rel="noopener noreferrer">
                {s.label}
              </a>
            </span>
          ))}
        </p>
        {photos.length ? (
          <p className="mt-3">
            <span className="eyebrow me-3 text-ink">{w.photos}</span>
            {photos.map((p, i) => (
              <span key={p.key}>
                {i ? " · " : ""}
                <a className="link" href={p.source} target="_blank" rel="noopener noreferrer">
                  {p.author}
                </a>
                {", "}
                <a className="link" href={p.licenseUrl} target="_blank" rel="noopener noreferrer license">
                  {p.license}
                </a>
                {t.wimPage.cropped}
              </span>
            ))}
          </p>
        ) : null}
      </section>
    </>
  );
}
