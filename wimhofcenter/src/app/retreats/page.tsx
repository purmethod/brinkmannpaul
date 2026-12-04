import type { Metadata } from "next";
import { NowInHouse } from "@/components/now-in-house";
import { PublicCalendar } from "@/components/public-calendar";
import { Reveal } from "@/components/reveal";
import { RetreatRow } from "@/components/retreat-row";
import { calendarWindow, todayIso } from "@/lib/format";
import { getBeds, getHouseSchedule, getUpcomingRetreats, nowAndNext } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Retreats",
  description: "Small retreats in the Wim Hof house at the foot of Śnieżka, Poland, led by hand-picked instructors. See when the house is free and book your place.",
};

export default async function RetreatsPage() {
  const today = todayIso();
  const { from, to } = calendarWindow(today);
  const [retreats, schedule, beds] = await Promise.all([getUpcomingRetreats(), getHouseSchedule(from, to), getBeds()]);
  const { now, next } = nowAndNext(retreats, today);
  const open = retreats.filter((r) => r.starts_on > today);

  return (
    <>
      <section className="wrap pt-36 md:pt-48">
        <p className="eyebrow rise mb-8 text-mute">In the house</p>
        <h1 className="display rise" style={{ ["--rise-delay" as string]: "0.15s" }}>Retreats</h1>
        <p className="lede rise mt-10 max-w-[30ch] text-mute md:mt-14" style={{ ["--rise-delay" as string]: "0.3s" }}>
          One group at a time, {beds} beds. Choose your days, book your place. When a retreat is full, the waitlist opens.
        </p>
      </section>

      {now || next ? (
        <section className="wrap pt-24 md:pt-36" aria-label={now ? "Now in the house" : "Next to arrive"}>
          <NowInHouse now={now} next={next} />
        </section>
      ) : null}

      <section id="book" className="wrap scroll-mt-24 py-24 md:py-36" aria-labelledby="open-retreats">
        <Reveal className="mb-10 flex items-end justify-between gap-6">
          <h2 id="open-retreats" className="headline">Open retreats</h2>
          <p className="meta hidden text-mute md:block">{open.length ? `${open.length} ahead` : ""}</p>
        </Reveal>
        <div className="mb-2 hidden grid-cols-12 gap-x-4 pb-4 md:grid">
          <span className="eyebrow col-span-2 text-mute">Dates</span>
          <span className="eyebrow col-span-4 text-mute">Retreat</span>
          <span className="eyebrow col-span-2 text-mute">Instructor</span>
          <span className="eyebrow col-span-2 text-mute">Places</span>
          <span className="eyebrow col-span-1 text-mute">Price</span>
          <span className="eyebrow col-span-1 text-right text-mute">Book</span>
        </div>
        <div className="hairline">
          {retreats.length === 0 ? (
            <p className="py-16 text-mute">New retreats are announced here. Few, and by invitation.</p>
          ) : (
            retreats.map((r, i) => (
              <Reveal key={r.id} delay={Math.min(i, 6) * 0.06}>
                <RetreatRow retreat={r} today={today} />
              </Reveal>
            ))
          )}
        </div>
      </section>

      <section id="calendar" className="scroll-mt-24 bg-mist/60" aria-labelledby="house-calendar">
        <div className="wrap py-24 md:py-36">
          <div className="mb-14 grid gap-8 md:grid-cols-12">
            <Reveal className="md:col-span-6">
              <p className="eyebrow mb-6 text-mute">The house calendar</p>
              <h2 id="house-calendar" className="headline max-w-[14ch]">When is the house free?</h2>
            </Reveal>
            <Reveal delay={0.1} className="md:col-span-5 md:col-start-8 md:self-end">
              <p className="text-[18px] leading-[1.65] text-mute">
                The house takes one group at a time, {beds} beds. Light blue days are retreats you can join: tap one to
                see it. Free days are open to the instructors of the house.
              </p>
            </Reveal>
          </div>
          <PublicCalendar entries={schedule} from={from} to={to} today={today} />
        </div>
      </section>
    </>
  );
}
