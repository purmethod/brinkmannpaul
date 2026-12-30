import { fit } from "./fit";
import { Reveal } from "@/components/reveal";
import { WeekendCalendar } from "@/components/weekend-calendar";
import { HowItWorks } from "@/components/weekends";
import { RetreatIncluded } from "@/components/retreat-included";
import type { WeekendView } from "@/lib/queries";
import { fill, MESSAGES } from "@/i18n";
import type { Locale } from "@/i18n/locales";

/** Where "Apply for a Retreat" leads: the calendar to pick a weekend, what a guest gets there, then how to get a place. */
export function WeekendsSection({
  weekends,
  today,
  places,
  price,
  heading = "h2",
  locale = "en",
}: {
  weekends: WeekendView[];
  today: string;
  places: number;
  /** price of a place, in cents */
  price: number;
  heading?: "h1" | "h2";
  locale?: Locale;
}) {
  const H = heading;
  const t = MESSAGES[locale].weekends;
  const eyebrow = fill(t.eyebrow, { places }, locale);
  return (
    <section id="weekends" className="wrap scroll-mt-20 pb-16 pt-16 md:pb-24 md:pt-24" aria-labelledby="weekends-title">
      {heading === "h1" ? (
        // the top of the page: shown at once (CSS only), not after the scripts have loaded
        <div className="room">
          <p className="eyebrow rise mb-6 text-mute">{eyebrow}</p>
          <H id="weekends-title" className="display fit rise" style={fit(t.title, { ["--rise-delay" as string]: "0.1s" })}>
            {t.title}
          </H>
          <p className="lede rise mt-6 max-w-[34ch] text-mute" style={{ ["--rise-delay" as string]: "0.2s" }}>{t.lede}</p>
        </div>
      ) : (
        <Reveal className="room">
          <p className="eyebrow mb-6 text-mute">{eyebrow}</p>
          <H id="weekends-title" className="headline fit" style={fit(t.title)}>
            {t.title}
          </H>
          <p className="lede mt-6 max-w-[34ch] text-mute">{t.lede}</p>
        </Reveal>
      )}

      <div className="mt-10 md:mt-14">
        <WeekendCalendar weekends={weekends} today={today} level={heading === "h1" ? 2 : 3} locale={locale} words={t} />
      </div>

      <Reveal className="mt-14 md:mt-20">
        <RetreatIncluded locale={locale} level={3} />
      </Reveal>

      <div className="mt-14 md:mt-20">
        <h3 className="title mb-2">{t.how}</h3>
        <Reveal delay={0.05}>
          <HowItWorks price={price} className="mt-6" locale={locale} />
        </Reveal>
      </div>
    </section>
  );
}
