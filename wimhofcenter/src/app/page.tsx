import Link from "next/link";
import { Breath } from "@/components/breath";
import { HeroReel } from "@/components/hero-reel";
import { HouseFacts } from "@/components/house-facts";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { placesText } from "@/components/weekends";
import { WeekendsSection } from "@/components/weekends-section";
import { house, pillars, site } from "@/content/site";
import { formatWeekend, todayIso } from "@/lib/format";
import { getBeds, getWeekends } from "@/lib/queries";
import { placesFor } from "@/lib/db/rules";

export const revalidate = 60;

export default async function Home() {
  const today = todayIso();
  const [weekends, beds] = await Promise.all([getWeekends(56), getBeds()]);
  const next = weekends.find((w) => w.state === "open" || (w.state === "led" && w.left > 0)) ?? null;
  const places = placesFor(beds);
  const clips = site.heroClips;

  return (
    <>
      {/* hero: short clips (the climb, the drum, the ice); without them the breathing circle in the fog */}
      <section className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink text-paper">
        {clips.length ? (
          <HeroReel clips={clips} />
        ) : (
          <div aria-hidden="true" className="absolute inset-[-20%] -z-10">
            <div className="fog h-full w-full" />
          </div>
        )}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/45 via-transparent to-ink/80" />

        {clips.length ? (
          <div className="flex-1" />
        ) : (
          /* the circle takes the free space above the place and the buttons, and never runs into them */
          <div className="flex flex-1 items-center justify-center pb-6 pt-28 md:pt-32">
            <div className="w-[max(150px,min(72vw,520px,calc(100svh_-_460px)))] sm:w-[max(200px,min(64vw,520px,calc(100svh_-_360px)))]">
              <Breath />
            </div>
          </div>
        )}

        <div className="wrap relative pb-[max(40px,env(safe-area-inset-bottom))] md:pb-16">
          <h1 className="sr-only">{site.name} · {site.place} · {site.foundation}</h1>
          <p aria-hidden="true" className="eyebrow rise mb-5 text-paper/70" style={{ ["--rise-delay" as string]: "0.4s" }}>
            {site.place}
          </p>
          {next ? (
            <Link
              href={`/retreats/${next.slug}`}
              className="rise mb-7 inline-flex max-w-full items-center gap-3 rounded-full border border-white/25 py-2 pl-3 pr-4 text-[14px] text-paper/90 backdrop-blur-sm transition-colors hover:border-white/60"
              style={{ ["--rise-delay" as string]: "0.5s" }}
            >
              <span aria-hidden="true" className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="breath absolute inset-0 rounded-full bg-glacier" />
              </span>
              <span className="truncate">
                Next · {formatWeekend(next.starts_on)} · {placesText(next)}
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          ) : null}
          <div className="rise flex flex-col gap-3 sm:flex-row" style={{ ["--rise-delay" as string]: "0.6s" }}>
            <Link href="#weekends" className="btn btn-light">Join a Retreat</Link>
            <Link href="/apply" className="btn btn-light-line">Apply to Teach</Link>
            <Link href="/build" className="btn btn-light-line">Help Build the Center</Link>
          </div>
        </div>
      </section>

      {/* right under the hero: the calendar and the weekends to sign up for */}
      <WeekendsSection weekends={weekends} today={today} places={places} />

      {/* the house in three lines */}
      <section className="wrap pb-28 pt-12 md:pb-44 md:pt-20">
        <Reveal>
          <p className="eyebrow mb-10 text-mute">The house</p>
        </Reveal>
        <Reveal>
          <p className="headline max-w-[16ch]">
            One house. Hand‑picked instructors. Thursday to Sunday.
          </p>
        </Reveal>
      </section>

      <section className="wrap pb-28 md:pb-44">
        <ol className="grid gap-px overflow-hidden rounded-[2px] bg-line md:grid-cols-3">
          {pillars.map((p, i) => (
            <li key={p.n} className="bg-paper py-8 pr-6 md:px-8 md:first:pl-0">
              <Reveal delay={i * 0.12} className="flex h-full min-h-[136px] flex-col justify-between md:min-h-[276px]">
                <span className="meta text-mute">{p.n}</span>
                <div>
                  <h2 className="title">{p.title}</h2>
                  <p className="mt-4 max-w-[30ch] text-mute">{p.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* the house: its picture once there is one, until then its facts */}
      <section className="wrap pb-28 md:pb-44">
        {house.heroImage ? (
          <Link href="/house" className="group block">
            <Reveal className="aspect-[4/5] overflow-hidden md:aspect-[16/8]">
              <div className="h-full w-full transition-transform duration-[1600ms] ease-[var(--ease-calm)] group-hover:scale-[1.02]">
                <Picture src={house.heroImage} alt={house.rooms[0].alt} />
              </div>
            </Reveal>
            <div className="mt-6 flex items-baseline justify-between gap-6">
              <h2 className="title">{house.title}</h2>
              <span className="arrow-link text-[15px]">
                Step inside <span aria-hidden="true">→</span>
              </span>
            </div>
          </Link>
        ) : (
          <div className="hairline pt-10 md:pt-14">
            <div className="grid gap-10 md:grid-cols-12">
              <Reveal className="md:col-span-6">
                <p className="eyebrow mb-8 text-mute">{site.place}</p>
                <h2 className="headline">{house.title}</h2>
              </Reveal>
              <Reveal delay={0.1} className="md:col-span-5 md:col-start-8 md:self-end">
                <p className="text-[18px] leading-[1.65] text-mute">{house.intro}</p>
                <p className="mt-8">
                  <Link href="/house" className="arrow-link text-[15px]">
                    Step inside <span aria-hidden="true">→</span>
                  </Link>
                </p>
              </Reveal>
            </div>
            <Reveal delay={0.15}>
              <HouseFacts beds={beds} className="mt-12 border-t border-line md:mt-16" />
            </Reveal>
          </div>
        )}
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
