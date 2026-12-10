import Link from "next/link";
import { Breath } from "@/components/breath";
import { HeroReel } from "@/components/hero-reel";
import { HouseFacts } from "@/components/house-facts";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { WeekendsSection } from "@/components/weekends-section";
import { house, idea, site } from "@/content/site";
import { todayIso } from "@/lib/format";
import { getBeds, getPrice, getWeekends } from "@/lib/queries";
import { placesFor } from "@/lib/db/rules";

export const revalidate = 60;

export default async function Home() {
  const today = todayIso();
  const [weekends, beds, price] = await Promise.all([getWeekends(56), getBeds(), getPrice()]);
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
          <div className="rise flex flex-col gap-3 sm:flex-row" style={{ ["--rise-delay" as string]: "0.6s" }}>
            <Link href="#weekends" className="btn btn-light">Apply for a Retreat</Link>
            <Link href="/apply" className="btn btn-light-line">Apply as an Instructor</Link>
            <Link href="/build" className="btn btn-light-line">Support the Center</Link>
          </div>
        </div>
      </section>

      {/* right under the hero: the calendar, then how to get a place */}
      <WeekendsSection weekends={weekends} today={today} places={places} price={price} />

      {/* the idea: participants first, then the instructors are told; at the place where the method was born */}
      <section className="wrap pb-20 md:pb-28" aria-labelledby="idea-title">
        <div className="hairline grid gap-8 pt-10 md:grid-cols-12 md:gap-10 md:pt-14">
          <Reveal className="md:col-span-6">
            <p className="eyebrow mb-6 text-mute">The idea</p>
            <h2 id="idea-title" className="headline max-w-[13ch]">{idea.title}</h2>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-5 md:col-start-8 md:self-end">
            <p className="text-[18px] leading-[1.6] text-mute">{idea.intro}</p>
          </Reveal>
        </div>
        <div className="mt-10 grid gap-px overflow-hidden bg-line md:mt-14 md:grid-cols-2">
          {idea.sides.map((side, i) => (
            <Reveal key={side.title} delay={i * 0.08} className="bg-paper py-6 pr-6 md:px-8 md:py-8 md:first:pl-0">
              <h3 className="title">{side.title}</h3>
              <p className="mt-3 max-w-[40ch] text-[16px] leading-[1.6] text-mute">{side.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* the house: its picture once there is one, until then its facts */}
      <section className="wrap pb-20 md:pb-28">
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

      {/* support the center */}
      <section className="wrap pb-20 md:pb-28">
        <div className="hairline grid gap-10 pt-10 md:grid-cols-12 md:pt-14">
          <Reveal className="md:col-span-6">
            <p className="eyebrow mb-8 text-mute">Support the center</p>
            <p className="headline max-w-[12ch]">Build the house with us.</p>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-5 md:col-start-8 md:self-end">
            <p className="text-[18px] leading-[1.65] text-mute">
              Bring an idea, support the build, or leave your name on the house: a wooden plaque at the entrance, on the door or
              along the stairs.
            </p>
            <Link href="/build" className="btn btn-ink mt-10">Support the Center</Link>
          </Reveal>
        </div>
      </section>

      {/* teach */}
      <section className="bg-ink text-paper">
        <div className="wrap py-20 md:py-28">
          <Reveal>
            <p className="eyebrow mb-10 text-paper/55">Instructors</p>
          </Reveal>
          <Reveal>
            <p className="headline max-w-[18ch]">
              Teach where the method was born. <span className="italic text-glacier">The house fills the weekend; you lead it.</span>
            </p>
          </Reveal>
          <Reveal delay={0.15} className="mt-12">
            <Link href="/apply" className="btn btn-light">Apply as an Instructor</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
