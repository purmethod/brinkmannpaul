import Link from "next/link";
import { Breath } from "@/components/breath";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { RetreatRow } from "@/components/retreat-row";
import { house, pillars, site } from "@/content/site";
import { formatDay, todayIso } from "@/lib/format";
import { getUpcomingRetreats, nowAndNext } from "@/lib/queries";

export const revalidate = 60;

export default async function Home() {
  const today = todayIso();
  const retreats = await getUpcomingRetreats(4);
  const { now } = nowAndNext(retreats, today);
  const shown = retreats.slice(0, 3);

  return (
    <>
      {/* hero: video (ice, breath, fog), the breathing circle with room around it, the place, three doors */}
      <section className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink text-paper">
        {site.heroVideo ? (
          <video
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70"
            src={site.heroVideo}
            poster={site.heroPoster ?? undefined}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
          />
        ) : (
          <div aria-hidden="true" className="absolute inset-[-20%] -z-10">
            <div className="fog h-full w-full" />
          </div>
        )}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/40 via-transparent to-ink/70" />

        {/* the circle takes the free space above the place and the buttons, and never runs into them */}
        <div className="flex flex-1 items-center justify-center pb-6 pt-24 md:pt-28">
          <div className="w-[max(160px,min(78vw,560px,calc(100svh_-_400px)))] sm:w-[max(200px,min(70vw,560px,calc(100svh_-_300px)))]">
            <Breath />
          </div>
        </div>

        <div className="wrap relative pb-[max(40px,env(safe-area-inset-bottom))] md:pb-16">
          <h1 className="sr-only">{site.name} · {site.place}</h1>
          <p aria-hidden="true" className="eyebrow rise mb-5 text-paper/70" style={{ ["--rise-delay" as string]: "0.4s" }}>
            {site.place}
          </p>
          <div className="rise flex flex-col gap-3 sm:flex-row" style={{ ["--rise-delay" as string]: "0.6s" }}>
            <Link href="/retreats" className="btn btn-light">Join a Retreat</Link>
            <Link href="/apply" className="btn btn-light-line">Apply to Teach</Link>
            <Link href="/build" className="btn btn-light-line">Help Build the Center</Link>
          </div>
        </div>
      </section>

      {/* the house in three lines */}
      <section className="wrap py-28 md:py-44">
        <Reveal>
          <p className="eyebrow mb-10 text-mute">The house</p>
        </Reveal>
        <Reveal>
          <p className="headline max-w-[16ch]">
            One house. Hand‑picked instructors. Retreats by invitation.
          </p>
        </Reveal>
      </section>

      <section className="wrap pb-28 md:pb-44">
        <ol className="grid gap-px overflow-hidden rounded-[2px] bg-line md:grid-cols-3">
          {pillars.map((p, i) => (
            <Reveal as="li" key={p.n} delay={i * 0.12} className="flex min-h-[200px] flex-col justify-between bg-paper py-8 pr-6 md:min-h-[340px] md:px-8 md:first:pl-0">
              <span className="meta text-mute">{p.n}</span>
              <div>
                <h2 className="title">{p.title}</h2>
                <p className="mt-4 max-w-[30ch] text-mute">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* next retreats */}
      <section className="wrap pb-28 md:pb-44">
        <div className="mb-8 flex items-end justify-between gap-6">
          <Reveal>
            <h2 className="headline">Retreats</h2>
          </Reveal>
          <Link href="/retreats" className="arrow-link mb-2 text-[15px]">
            All retreats <span aria-hidden="true">→</span>
          </Link>
        </div>
        {now?.instructor ? (
          <Link
            href={`/instructors/${now.instructor.slug}`}
            className="mb-6 flex items-center gap-3 text-[15px] text-mute transition-colors hover:text-ink"
          >
            <span aria-hidden="true" className="relative flex h-3 w-3 items-center justify-center">
              <span className="breath absolute inset-0 rounded-full bg-glacier" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-ink" />
            </span>
            <span>
              Now in the house: <span className="text-ink">{now.instructor.display_name}</span>, until{" "}
              {formatDay(now.ends_on ?? now.starts_on)}
            </span>
          </Link>
        ) : null}
        <div className="hairline">
          {shown.length === 0 ? (
            <p className="py-12 text-mute">New retreats are announced here. Few, and by invitation.</p>
          ) : (
            shown.map((r) => <RetreatRow key={r.id} retreat={r} today={today} />)
          )}
        </div>
      </section>

      {/* the house */}
      <section className="pb-28 md:pb-44">
        <Link href="/house" className="group block">
          <div className="wrap">
            <Reveal className="aspect-[4/5] overflow-hidden md:aspect-[16/8]">
              <div className="h-full w-full transition-transform duration-[1600ms] ease-[var(--ease-calm)] group-hover:scale-[1.02]">
                <Picture src={house.heroImage} alt={house.rooms[0].alt} label="Image · The house" />
              </div>
            </Reveal>
            <div className="mt-6 flex items-baseline justify-between gap-6">
              <p className="title">The House</p>
              <span className="arrow-link text-[15px]">
                Step inside <span aria-hidden="true">→</span>
              </span>
            </div>
          </div>
        </Link>
      </section>

      {/* help build */}
      <section className="wrap pb-28 md:pb-44">
        <div className="hairline grid gap-10 pt-10 md:grid-cols-12 md:pt-14">
          <Reveal className="md:col-span-6">
            <p className="eyebrow mb-8 text-mute">Help build the center</p>
            <p className="headline max-w-[12ch]">Build the house with us.</p>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-5 md:col-start-8 md:self-end">
            <p className="text-[18px] leading-[1.65] text-mute">
              Bring an idea, support the build, or leave your name on the house: a wooden plaque at the entrance, on the door or
              along the stairs.
            </p>
            <Link href="/build" className="btn btn-ink mt-10">Help Build the Center</Link>
          </Reveal>
        </div>
      </section>

      {/* teach */}
      <section className="bg-ink text-paper">
        <div className="wrap py-28 md:py-44">
          <Reveal>
            <p className="eyebrow mb-10 text-paper/55">Instructors</p>
          </Reveal>
          <Reveal>
            <p className="headline max-w-[18ch]">
              Not every instructor teaches here. <span className="italic text-glacier">Every instructor here is chosen.</span>
            </p>
          </Reveal>
          <Reveal delay={0.15} className="mt-12">
            <Link href="/apply" className="btn btn-light">Apply to Teach</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
