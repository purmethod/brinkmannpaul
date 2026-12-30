import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { WeekendRow } from "@/components/weekends";
import { site } from "@/content/site";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";
import { teaches } from "@/lib/db/views";
import { getInstructor } from "@/lib/queries";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/instructors/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { t } = await getMessages();
  const instructor = await getInstructor(slug);
  if (!instructor) return { title: t.home.instructors };
  const what = teaches(instructor, t.instructorsPage.yoga);
  // a shared profile link reads as this instructor, teaching here
  const share = `${what ? `${what}. ` : ""}${t.instructorsPage.share}`;
  return {
    title: instructor.display_name,
    description: instructor.headline ?? share,
    openGraph: { siteName: `${site.name} · ${t.foundation}`, type: "profile", title: `${instructor.display_name} · ${site.name}`, description: share },
    twitter: { card: "summary_large_image", title: `${instructor.display_name} · ${site.name}`, description: share },
  };
}

export default async function InstructorPage({ params }: PageProps<"/instructors/[slug]">) {
  const { slug } = await params;
  const { locale, t } = await getMessages();
  const g = t.instructorsPage;
  const i = await getInstructor(slug);
  if (!i) notFound();

  const what = teaches(i, g.yoga);
  const facts = [
    what ? { label: g.teaches, value: what } : null,
    i.country ? { label: g.from, value: i.country } : null,
    i.years_experience != null ? { label: g.teaching, value: fill(g.years, { n: i.years_experience }, locale) } : null,
    i.sessions_led != null ? { label: g.led, value: fill(g.sessions, { n: i.sessions_led }, locale) } : null,
  ].filter((f): f is { label: string; value: string } => Boolean(f));

  const instagram = i.instagram?.replace(/^@/, "");
  const name = i.display_name.split(" ")[0];

  return (
    <>
      <section className="wrap grid gap-12 pt-32 md:grid-cols-12 md:gap-12 md:pt-48">
        {i.photo ? (
          <div className="md:col-span-5">
            <div className="rise aspect-[4/5] overflow-hidden">
              <Picture src={i.photo} alt={i.display_name} priority />
            </div>
          </div>
        ) : null}
        <div className={`flex flex-col ${i.photo ? "md:col-span-6 md:col-start-7" : "md:col-span-8"}`}>
          <Link href="/instructors" className="eyebrow rise tap mb-8 text-mute">
            <span aria-hidden="true" className="flip-rtl">←</span> {t.home.instructors}
          </Link>
          <h1 className="headline rise" style={{ ["--rise-delay" as string]: "0.15s" }}>{i.display_name}</h1>
          {/* what the instructors write about themselves stays in their own words */}
          {i.headline ? (
            <p className="lede rise mt-8 text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>{i.headline}</p>
          ) : null}
          <dl className="hairline mt-12 grid grid-cols-2">
            {facts.map((f) => (
              <div key={f.label} className="border-b border-line py-5 pe-4">
                <dt className="eyebrow mb-2 text-mute">{f.label}</dt>
                <dd className="meta text-[15px]">{f.value}</dd>
              </div>
            ))}
          </dl>
          {i.bio ? <p className="mt-12 max-w-[56ch] whitespace-pre-line text-[18px] leading-[1.7]">{i.bio}</p> : null}
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-[15px]">
            {instagram ? (
              <a className="arrow-link" href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer">
                Instagram <span aria-hidden="true">↗</span>
              </a>
            ) : null}
            {i.website ? (
              <a className="arrow-link" href={i.website} target="_blank" rel="noreferrer">
                Website <span aria-hidden="true">↗</span>
              </a>
            ) : null}
            {i.video_url ? (
              <a className="arrow-link" href={i.video_url} target="_blank" rel="noreferrer">
                {g.watch} <span aria-hidden="true">↗</span>
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <section className="wrap py-24 md:py-36">
        <Reveal>
          <h2 className="title mb-6">{fill(g.weekendsWith, { name })}</h2>
        </Reveal>
        <div className="hairline">
          {i.weekends.length === 0 ? (
            <p className="py-12 text-mute">
              {g.noWeekend}{" "}
              <Link href="/retreats" className="link">{g.seeWeekends}</Link>
            </p>
          ) : (
            i.weekends.map((w) => <WeekendRow key={w.slug} weekend={w} t={t} locale={locale} />)
          )}
        </div>
      </section>
    </>
  );
}
