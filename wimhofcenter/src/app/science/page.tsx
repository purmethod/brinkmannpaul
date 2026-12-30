import { picture } from "@/content/pictures";
import type { Metadata } from "next";
import Link from "next/link";
import { Honeycomb, type Cell } from "@/components/honeycomb";
import { KIND_LABEL, PUBMED_SEARCH, SCIENCE_SOURCE, studies } from "@/content/science";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.science.metaTitle, description: t.science.metaDescription };
}

/**
 * Every study as a hex, newest first, and at the end the way to learn it; under the honeycomb, each
 * study told in a few lines with its paper.
 */
export default async function SciencePage() {
  const { locale, t } = await getMessages();
  const s = t.science;
  const cells: Cell[] = [
    { key: "title", eyebrow: s.eyebrow, title: s.title, long: true, h1: true },
    ...studies.flatMap<Cell>((st, i) => [
      {
        key: st.slug,
        eyebrow: st.year,
        title: st.head[locale],
        long: true,
        text: st.who.split(",")[0],
        href: `#${st.slug}`,
      },
      // Paul's pictures of Wim, a little way into the studies and further down
      ...(i === 2 ? picture("lotus", locale) : []),
      ...(i === 9 ? picture("block", locale) : []),
      ...(i === 17 ? picture("frost", locale) : []),
    ]),
    { key: "spot", eyebrow: t.home.tease.spot, title: t.home.spot, long: true, href: "/retreats" },
  ];

  return (
    <>
      <Honeycomb cells={cells} top="var(--head)" headingLevel="none" />

      <section>
        <div className="wrap grid gap-10 py-16 md:grid-cols-12 md:py-24">
          <div className="md:col-span-7">
            <p className="lede">{s.intro}</p>
            <p className="mt-6 max-w-[60ch] text-[15px] text-mute">{s.note}</p>
          </div>
          <div className="flex flex-col items-start gap-3 text-[15px] md:col-span-4 md:col-start-9 md:self-end">
            <a className="link" href={SCIENCE_SOURCE} target="_blank" rel="noopener noreferrer">
              {s.source} <span aria-hidden="true">↗</span>
            </a>
            <a className="link" href={PUBMED_SEARCH} target="_blank" rel="noopener noreferrer">
              {s.pubmed} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <ol className="wrap">
          {studies.map((st) => (
            <li key={st.slug} id={st.slug} className="scroll-mt-[calc(var(--head)+16px)] border-t border-line py-10 md:grid md:grid-cols-12 md:gap-10 md:py-12">
              <div className="md:col-span-3">
                <p className="text-[2.4rem] font-bold leading-none text-sea">{st.year}</p>
                <p className="eyebrow mt-3 text-mute">{KIND_LABEL[st.kind][locale]}</p>
              </div>
              <div className="mt-5 md:col-span-8 md:mt-0">
                <h2 className="title">{st.head[locale]}</h2>
                <p className="mt-4 max-w-[62ch] text-[17px] leading-[1.65]">{st.text[locale]}</p>
                <p className="meta mt-5 text-mute">
                  {st.who} · {st.where}
                </p>
                {st.title ? (
                  <p className="paper-title mt-2 max-w-[70ch] text-[14px] italic text-mute" lang="en">
                    <span className="sr-only">{s.original}: </span>
                    {st.title}
                  </p>
                ) : null}
                <p className="mt-5 text-[15px]">
                  {st.url ? (
                    <a className="arrow-link" href={st.url} target="_blank" rel="noopener noreferrer">
                      {s.paper} <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    <span className="text-mute">{s.noPaper}</span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="wrap border-t border-line pb-24 pt-12">
          <Link className="btn btn-ink" href="/retreats">
            {t.home.spot} <span aria-hidden="true" className="flip-rtl">→</span>
          </Link>
        </p>
      </section>
    </>
  );
}
