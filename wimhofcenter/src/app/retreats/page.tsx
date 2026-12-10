import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { WeekendRow } from "@/components/weekends";
import { WeekendsSection } from "@/components/weekends-section";
import { placesFor } from "@/lib/db/rules";
import { formatWeekend, todayIso } from "@/lib/format";
import { getBeds, getWeekendNow, getWeekends } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Retreats",
  description:
    "Weekend retreats in the Wim Hof house at the foot of Śnieżka, Poland: Thursday to Sunday, 17 participants, three instructors. See which weekends are free and sign up for free.",
};

export default async function RetreatsPage() {
  const today = todayIso();
  const [weekends, beds, now] = await Promise.all([getWeekends(56), getBeds(), getWeekendNow()]);
  const places = placesFor(beds);
  const later = weekends.slice(8, 26);

  return (
    <>
      <div className="pt-16 md:pt-20">
        {now?.lead ? (
          <div className="wrap pt-14">
            <Link
              href={`/instructors/${now.lead.slug}`}
              className="flex items-center gap-3 text-[15px] text-mute transition-colors hover:text-ink"
            >
              <span aria-hidden="true" className="relative flex h-3 w-3 items-center justify-center">
                <span className="breath absolute inset-0 rounded-full bg-glacier" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-ink" />
              </span>
              <span>
                In the house now: {formatWeekend(now.starts_on)}, with <span className="text-ink">{now.lead.display_name}</span>
              </span>
            </Link>
          </div>
        ) : null}
        <WeekendsSection weekends={weekends} today={today} places={places} heading="h1" more={false} />
      </div>

      {later.length ? (
        <section className="wrap pb-24 md:pb-36" aria-labelledby="later">
          <Reveal>
            <h2 id="later" className="title mb-2">Later</h2>
          </Reveal>
          <div className="hairline">
            {later.map((w) => (
              <WeekendRow key={w.slug} weekend={w} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
