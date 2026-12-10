import { Reveal } from "@/components/reveal";
import { WeekendCalendar } from "@/components/weekend-calendar";
import { HowItWorks } from "@/components/weekends";
import { holdsRun } from "@/lib/db";
import type { WeekendView } from "@/lib/queries";

/** Where "Apply for a Retreat" leads: the calendar to pick a weekend, then how to get a place. Nothing else. */
export function WeekendsSection({
  weekends,
  today,
  places,
  price,
  heading = "h2",
}: {
  weekends: WeekendView[];
  today: string;
  places: number;
  /** price of a place, in cents */
  price: number;
  heading?: "h1" | "h2";
}) {
  const H = heading;
  return (
    <section id="weekends" className="wrap scroll-mt-20 pb-16 pt-16 md:pb-24 md:pt-24" aria-labelledby="weekends-title">
      {heading === "h1" ? (
        // the top of the page: shown at once (CSS only), not after the scripts have loaded
        <div>
          <p className="eyebrow rise mb-6 text-mute">Only {places} places a weekend</p>
          <H id="weekends-title" className="display rise" style={{ ["--rise-delay" as string]: "0.1s" }}>
            Choose your weekend.
          </H>
        </div>
      ) : (
        <Reveal>
          <p className="eyebrow mb-6 text-mute">Only {places} places a weekend</p>
          <H id="weekends-title" className="headline">
            Choose your weekend.
          </H>
        </Reveal>
      )}

      <div className="mt-10 md:mt-14">
        <WeekendCalendar weekends={weekends} today={today} level={heading === "h1" ? 2 : 3} />
      </div>

      <div className="mt-14 md:mt-20">
        <h3 className="title mb-2">How to get a place</h3>
        <Reveal delay={0.05}>
          <HowItWorks price={price} paying={holdsRun()} className="mt-6" />
        </Reveal>
      </div>
    </section>
  );
}
