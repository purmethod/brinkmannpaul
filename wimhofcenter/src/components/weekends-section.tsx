import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { WeekendCalendar } from "@/components/weekend-calendar";
import { HowItWorks, WeekendRow } from "@/components/weekends";
import type { WeekendView } from "@/lib/queries";

/**
 * The weekends, where "Join a Retreat" leads: how it works, the calendar, the next weekends to sign up for.
 * `weekends` reaches a year ahead; the list shows the first `listed`.
 */
export function WeekendsSection({
  weekends,
  today,
  places,
  listed = 8,
  heading = "h2",
  more = true,
}: {
  weekends: WeekendView[];
  today: string;
  places: number;
  listed?: number;
  heading?: "h1" | "h2";
  more?: boolean;
}) {
  const H = heading;
  const shown = weekends.slice(0, listed);
  return (
    <section id="weekends" className="wrap scroll-mt-20 py-24 md:py-36" aria-labelledby="weekends-title">
      <div className="grid gap-8 md:grid-cols-12">
        <Reveal className="md:col-span-7">
          <p className="eyebrow mb-8 text-mute">Retreats · Thursday to Sunday</p>
          <H id="weekends-title" className={heading === "h1" ? "display" : "headline"}>
            Choose your weekend.
          </H>
        </Reveal>
        <Reveal delay={0.1} className="md:col-span-4 md:col-start-9 md:self-end">
          <p className="text-[18px] leading-[1.65] text-mute">
            {places} places a weekend. Signing up is free. Arrival on Thursday, departure on Sunday; Monday to Wednesday
            the house rests.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 md:mt-20">
        <WeekendCalendar weekends={weekends} today={today} />
      </div>

      <div className="mt-16 md:mt-24">
        <div className="mb-2 flex items-end justify-between gap-6">
          <h3 className="title">Next weekends</h3>
          {more ? (
            <Link href="/retreats#all" className="arrow-link mb-1 text-[15px]">
              All weekends <span aria-hidden="true">→</span>
            </Link>
          ) : null}
        </div>
        <div id={more ? undefined : "all"} className="hairline scroll-mt-24">
          {shown.map((w) => (
            <WeekendRow key={w.slug} weekend={w} />
          ))}
        </div>
      </div>

      <div className="mt-20 md:mt-28">
        <h3 className="title mb-2">How a weekend comes about</h3>
        <Reveal delay={0.05}>
          <HowItWorks places={places} className="mt-6" />
        </Reveal>
      </div>
    </section>
  );
}
