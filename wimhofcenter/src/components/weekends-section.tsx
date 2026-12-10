import { Reveal } from "@/components/reveal";
import { WeekendCalendar } from "@/components/weekend-calendar";
import { HowItWorks } from "@/components/weekends";
import type { WeekendView } from "@/lib/queries";

/** Where "Apply for a Retreat" leads: the calendar to pick a weekend, then how to get a place. Nothing else. */
export function WeekendsSection({
  weekends,
  today,
  places,
  heading = "h2",
}: {
  weekends: WeekendView[];
  today: string;
  places: number;
  heading?: "h1" | "h2";
}) {
  const H = heading;
  return (
    <section id="weekends" className="wrap scroll-mt-20 py-24 md:py-36" aria-labelledby="weekends-title">
      <Reveal>
        <p className="eyebrow mb-8 text-mute">Only {places} places a weekend</p>
        <H id="weekends-title" className={heading === "h1" ? "display" : "headline"}>
          Choose your weekend.
        </H>
      </Reveal>

      <div className="mt-12 md:mt-16">
        <WeekendCalendar weekends={weekends} today={today} />
      </div>

      <div className="mt-20 md:mt-28">
        <h3 className="title mb-2">How to get a place</h3>
        <Reveal delay={0.05}>
          <HowItWorks places={places} className="mt-6" />
        </Reveal>
      </div>
    </section>
  );
}
