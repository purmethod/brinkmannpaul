import { fit } from "@/components/fit";
import type { Metadata } from "next";
import { Reveal } from "@/components/reveal";
import { getPlaqueSpots, getPlaqueWall } from "@/lib/queries";
import { DEFAULT_SPOTS } from "@/lib/db/types";
import { fill } from "@/i18n";
import { moneyIn } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { IdeaForm, PlaceForm, SupportForm } from "./build-forms";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.build.metaTitle, description: t.build.metaDescription };
}

type SpotKey = keyof typeof import("@/i18n/messages/en").en.build.spots;
const isSpot = (k: string): k is SpotKey => k === "entrance" || k === "door" || k === "stairs";

export default async function BuildPage() {
  const [plain, wall, { locale, t }] = await Promise.all([getPlaqueSpots(), getPlaqueWall(), getMessages()]);
  const b = t.build;
  // the house's own three places speak each language; a place the admin renamed keeps its own words
  const own = (key: string, label: string, description: string) => {
    const d = DEFAULT_SPOTS.find((x) => x.key === key);
    return d && isSpot(key) && d.label === label && d.description === description ? b.spots[key] : { label, description };
  };
  const spots = plain.map((s) => ({ ...s, ...own(s.key, s.label, s.description) }));
  const wallLabel = (label: string) => {
    const d = DEFAULT_SPOTS.find((x) => x.label === label);
    return d && isSpot(d.key) ? b.spots[d.key].label : label;
  };
  const PARTS = [
    { n: "01", id: "idea", title: b.idea },
    { n: "02", id: "support", title: b.support },
    { n: "03", id: "place", title: b.place },
  ];
  const price = spots[0]?.price_cents ?? 100000;
  const left = spots.reduce((n, s) => n + s.places_left, 0);
  const total = spots.reduce((n, s) => n + s.places, 0);

  return (
    <>
      <section className="wrap room pt-36 md:pt-48">
        <p className="eyebrow rise mb-8 text-mute">{b.eyebrow}</p>
        <h1 className="display fit rise min-w-min max-w-[10ch]" style={fit(b.title, { ["--rise-delay" as string]: "0.15s" })}>
          {b.title}
        </h1>
        <p className="lede rise mt-10 max-w-[30ch] text-mute md:mt-14" style={{ ["--rise-delay" as string]: "0.3s" }}>
          {b.lede}
        </p>
        <nav aria-label={b.onThisPage} className="rise mt-16 grid md:mt-24 md:grid-cols-3" style={{ ["--rise-delay" as string]: "0.45s" }}>
          {PARTS.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="group flex items-baseline gap-5 border-t border-line py-6 md:pr-8">
              <span className="meta text-mute">{p.n}</span>
              <span className="title transition-opacity group-hover:opacity-60">{p.title}</span>
              <span aria-hidden="true" className="ml-auto text-mute transition-transform group-hover:translate-y-0.5">↓</span>
            </a>
          ))}
        </nav>
      </section>

      {/* 01 · ideas */}
      <section id="idea" aria-labelledby="idea-title" className="wrap scroll-mt-24 py-24 md:py-36">
        <div className="grid gap-12 md:grid-cols-12">
          <Reveal className="room min-w-0 md:col-span-5">
            <p className="meta mb-6 text-mute">01</p>
            <h2 id="idea-title" className="headline fit min-w-min max-w-[10ch]" style={fit(b.idea)}>
              {b.idea}
            </h2>
            <p className="mt-8 max-w-[34ch] text-[18px] leading-[1.65] text-mute">{b.ideaText}</p>
          </Reveal>
          <div className="min-w-0 md:col-span-6 md:col-start-7">
            <IdeaForm words={b} form={t.form} />
          </div>
        </div>
      </section>

      {/* 02 · support */}
      <section id="support" aria-labelledby="support-title" className="scroll-mt-24 bg-mist/60">
        <div className="wrap grid gap-12 py-24 md:grid-cols-12 md:py-36">
          <Reveal className="room min-w-0 md:col-span-5">
            <p className="meta mb-6 text-mute">02</p>
            <h2 id="support-title" className="headline fit min-w-min max-w-[10ch]" style={fit(b.support)}>
              {b.support}
            </h2>
            <p className="mt-8 max-w-[34ch] text-[18px] leading-[1.65] text-mute">{b.supportText}</p>
          </Reveal>
          <div className="min-w-0 md:col-span-6 md:col-start-7 md:self-end">
            <SupportForm words={b} locale={locale} />
          </div>
        </div>
      </section>

      {/* 03 · a place on the house */}
      <section id="place" aria-labelledby="place-title" className="wrap scroll-mt-24 py-24 md:py-36">
        <div className="mb-16 grid gap-10 md:mb-20 md:grid-cols-12">
          <Reveal className="room min-w-0 md:col-span-6">
            <p className="meta mb-6 text-mute">03</p>
            <h2 id="place-title" className="headline fit min-w-min max-w-[12ch]" style={fit(b.place)}>
              {b.place}
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-5 md:col-start-8 md:self-end">
            <p className="text-[18px] leading-[1.65] text-mute">
              {fill(b.placeText, { price: moneyIn(price, locale) })} {left > 0 ? fill(b.left, { left: String(left), total: String(total) }) : b.allTaken}
            </p>
          </Reveal>
        </div>
        <PlaceForm spots={spots} words={b} form={t.form} locale={locale} />

        {wall.length > 0 ? (
          <div className="mt-28 md:mt-36">
            <p className="eyebrow mb-8 text-mute">{b.wall}</p>
            <ul className="hairline grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {wall.map((w, i) => (
                <li key={i} className="flex items-baseline justify-between gap-6 border-b border-line py-4">
                  <span className="font-serif text-[1.35rem] uppercase leading-tight tracking-[0.08em]">{w.inscription}</span>
                  <span className="meta shrink-0 text-[12px] text-mute">{wallLabel(w.spot_label)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </>
  );
}
