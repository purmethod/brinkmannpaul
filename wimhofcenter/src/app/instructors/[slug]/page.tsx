import type { Metadata } from "next";
import { en } from "@/i18n/messages/en";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { WeekendRow } from "@/components/weekends";
import { teaches } from "@/lib/db/views";
import { getInstructor } from "@/lib/queries";
import { site } from "@/content/site";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/instructors/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const instructor = await getInstructor(slug);
  if (!instructor) return { title: "Instructor" };
  const what = teaches(instructor);
  // a shared profile link reads as this instructor, teaching here
  const share = `Instructor of the house${what ? `: ${what}` : ""}. Weekends from Thursday to Sunday at Śnieżka, Poland.`;
  return {
    title: instructor.display_name,
    description: instructor.headline ?? share,
    openGraph: { siteName: `${site.name} · ${en.foundation}`, type: "profile", title: `${instructor.display_name} · ${site.name}`, description: share },
    twitter: { card: "summary_large_image", title: `${instructor.display_name} · ${site.name}`, description: share },
  };
}

export default async function InstructorPage({ params }: PageProps<"/instructors/[slug]">) {
  const { slug } = await params;
  const i = await getInstructor(slug);
  if (!i) notFound();

  const facts = [
    teaches(i) ? { label: "Teaches", value: teaches(i) } : null,
    i.country ? { label: "From", value: i.country } : null,
    i.years_experience != null ? { label: "Teaching", value: `${i.years_experience} years` } : null,
    i.sessions_led != null ? { label: "Led", value: `${i.sessions_led} workshops & retreats` } : null,
  ].filter((f): f is { label: string; value: string } => Boolean(f));

  const instagram = i.instagram?.replace(/^@/, "");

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
          <Link href="/instructors" className="eyebrow rise mb-8 text-mute">← Instructors</Link>
          <h1 className="headline rise" style={{ ["--rise-delay" as string]: "0.15s" }}>{i.display_name}</h1>
          {i.headline ? (
            <p className="lede rise mt-8 text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>{i.headline}</p>
          ) : null}
          <dl className="hairline mt-12 grid grid-cols-2">
            {facts.map((f) => (
              <div key={f.label} className="border-b border-line py-5 pr-4">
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
                Watch the introduction <span aria-hidden="true">↗</span>
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <section className="wrap py-24 md:py-36">
        <Reveal>
          <h2 className="title mb-6">Weekends with {i.display_name.split(" ")[0]}</h2>
        </Reveal>
        <div className="hairline">
          {i.weekends.length === 0 ? (
            <p className="py-12 text-mute">
              No weekend ahead yet. Every full weekend is led by an instructor of the house.{" "}
              <Link href="/retreats" className="link">See the weekends</Link>
            </p>
          ) : (
            i.weekends.map((w) => <WeekendRow key={w.slug} weekend={w} />)
          )}
        </div>
      </section>
    </>
  );
}
