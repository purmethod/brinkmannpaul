import type { Metadata } from "next";
import { Reveal } from "@/components/reveal";
import { RetreatRow } from "@/components/retreat-row";
import { getUpcomingRetreats } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Retreats",
  description: "Small retreats in the Wim Hof house in Stroe, led by hand-picked instructors.",
};

export default async function RetreatsPage() {
  const retreats = await getUpcomingRetreats();
  return (
    <>
      <section className="wrap pt-36 md:pt-48">
        <p className="eyebrow rise mb-8 text-mute">In the house</p>
        <h1 className="display rise" style={{ ["--rise-delay" as string]: "0.15s" }}>Retreats</h1>
        <p className="lede rise mt-10 max-w-[30ch] text-mute md:mt-14" style={{ ["--rise-delay" as string]: "0.3s" }}>
          A few days of breath and cold, in small groups. When a retreat is full, the waitlist opens.
        </p>
      </section>
      <section className="wrap py-24 md:py-36">
        <div className="mb-2 hidden grid-cols-12 gap-x-4 pb-4 md:grid">
          <span className="eyebrow col-span-2 text-mute">Dates</span>
          <span className="eyebrow col-span-5 text-mute">Retreat</span>
          <span className="eyebrow col-span-2 text-mute">Instructor</span>
          <span className="eyebrow col-span-2 text-mute">Places</span>
          <span className="eyebrow col-span-1 text-right text-mute">Price</span>
        </div>
        <div className="hairline">
          {retreats.length === 0 ? (
            <p className="py-16 text-mute">New retreats are announced here. Few, and by invitation.</p>
          ) : (
            retreats.map((r, i) => (
              <Reveal key={r.id} delay={Math.min(i, 6) * 0.06}>
                <RetreatRow retreat={r} />
              </Reveal>
            ))
          )}
        </div>
      </section>
    </>
  );
}
