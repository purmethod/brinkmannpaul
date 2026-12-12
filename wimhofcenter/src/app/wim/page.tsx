import type { Metadata } from "next";
import { Sheets, type Sheet } from "@/components/hex-sheet";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { studies } from "@/content/science";
import { bornText, life, lifeSheets, lifeSources, safety, safetySheet, wimPhotos } from "@/content/wim";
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
    return p ? [{ key: `photo-${p.key}`, tone: "ice", image: p.src, label: p.alt[locale], credit: `${p.author}, ${p.license}` }] : [];
  };
  let n = 0;
  const sleep = (): Cell => ({ key: `sleep-${++n}`, tone: n % 2 ? "cream" : "sun", eyebrow: e.sleep, title: t.home.sleep, long: true, href: "/retreats" });
  // every hex of his life opens its story first; from there, the original article, the film, the book
  const sheets: Sheet[] = [];
  const told = (id: string, tone: Cell["tone"], eyebrow: Sheet["eyebrow"], title: Sheet["title"]) => {
    const s = lifeSheets[id];
    if (s) sheets.push({ id, tone, eyebrow, title, paragraphs: s.paragraphs, more: s.more, sources: s.sources });
    return s ? id : undefined;
  };
  const step = (key: string, tone: Cell["tone"]): Cell => {
    const s = life.find((x) => x.key === key)!;
    const when = typeof s.when === "string" ? s.when : s.when[locale];
    return { key: s.key, tone, eyebrow: when, title: s.title[locale], text: s.text[locale], sheet: told(s.key, tone, when, s.title[locale]) };
  };
  const study = (slug: string, tone: Cell["tone"]): Cell[] => {
    const s = studies.find((x) => x.slug === slug);
    return s ? [{ key: s.slug, tone, eyebrow: s.year, title: s.head[locale], long: true, href: `/science#${s.slug}` }] : [];
  };

  const cells: Cell[] = [
    { key: "title", tone: "deep", eyebrow: w.eyebrow, title: w.title, long: true, h1: true, image: portrait, sheet: told("wim", "deep", w.eyebrow, "Wim Hof") },
    { key: "born", tone: "cream", eyebrow: e.born, title: w.born, text: bornText[locale], long: true, sheet: told("born", "cream", e.born, w.born) },
    step("seventeen", "glacier"),
    step("grief", "sea"),
    step("under-ice", "deep"),
    sleep(),
    step("half-marathon", "ice"),
    step("everest", "deep"),
    ...photo("ice-2007"),
    step("arctic-marathon", "glacier"),
    step("ice", "sea"),
    sleep(),
    step("namib", "sun"),
    step("lab", "deep"),
    ...study(TESTED[0], "ice"),
    ...study(TESTED[1], "cream"),
    sleep(),
    step("film", "glacier"),
    ...photo("amsterdam-2015"),
    step("book", "sea"),
    { key: "breath", tone: "deep", eyebrow: e.breath, title: w.breath.title, text: w.breath.text, href: "/science" },
    { key: "cold", tone: "glacier", eyebrow: e.cold, title: w.cold.title, text: w.cold.text, href: "/science" },
    { key: "commitment", tone: "sun", eyebrow: e.commitment, title: w.commitment.title, text: w.commitment.text, href: "/retreats" },
    { key: "safety", tone: "ice", eyebrow: e.safety, title: safety.title[locale], text: safety.text[locale], sheet: "safety" },
    { key: "began", tone: "deep", eyebrow: e.began, title: w.began, long: true, href: "/house" },
    { key: "spot", tone: "sun", eyebrow: e.spot, title: t.home.spot, long: true, href: "/retreats" },
  ];

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" />
      <Sheets
        close={t.sheet.close}
        sourcesLabel={t.sheet.sources}
        sheets={[...sheets, { id: "safety", tone: "ice", eyebrow: e.safety, title: safety.title[locale], paragraphs: safetySheet.map((p) => p[locale]) }]}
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
                {", cropped"}
              </span>
            ))}
          </p>
        ) : null}
      </section>
    </>
  );
}
