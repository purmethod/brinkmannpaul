import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { house } from "@/content/site";
import { getBeds } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "The House",
  description: house.intro,
};

export default async function HousePage() {
  const beds = await getBeds();
  const facts = [
    { label: "Beds", value: String(beds) },
    { label: "Groups", value: "One at a time" },
    { label: "Booked", value: "By the day" },
    { label: "Where", value: "Stroe, Veluwe" },
  ];
  return (
    <>
      <section className="wrap pt-36 md:pt-48">
        <p className="eyebrow rise mb-8 text-mute">Stroe · The Netherlands</p>
        <h1 className="display rise" style={{ ["--rise-delay" as string]: "0.15s" }}>{house.title}</h1>
        <p className="lede rise mt-10 max-w-[28ch] text-mute md:mt-14" style={{ ["--rise-delay" as string]: "0.3s" }}>
          {house.intro}
        </p>
      </section>

      <section className="mt-20 md:mt-32">
        <div className="wrap">
          <Reveal className="aspect-[4/5] overflow-hidden md:aspect-[21/10]">
            <Picture src={house.heroImage} alt="The house in Stroe" label="Image · The house" priority />
          </Reveal>
          <dl className="hairline mt-10 grid grid-cols-2 md:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="py-6 pr-4">
                <dt className="eyebrow mb-3 text-mute">{f.label}</dt>
                <dd className="font-serif text-[2rem] leading-none">{f.value}</dd>
              </div>
            ))}
          </dl>
          <Link href="/retreats#calendar" className="arrow-link mt-2 text-[15px]">
            See when the house is free <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="wrap py-28 md:py-44">
        <div className="flex flex-col gap-28 md:gap-44">
          {house.rooms.map((room, i) => (
            <article key={room.key} className="grid items-end gap-8 md:grid-cols-12 md:gap-12">
              <Reveal
                className={`aspect-[4/5] overflow-hidden md:col-span-7 ${i % 2 ? "md:order-2 md:col-start-6" : ""}`}
              >
                <Picture src={room.image} alt={room.alt} label={`Image · ${room.title}`} />
              </Reveal>
              <Reveal delay={0.1} className={`md:col-span-4 ${i % 2 ? "md:order-1 md:col-start-1" : "md:col-start-9"}`}>
                <p className="meta mb-5 text-mute">0{i + 1}</p>
                <h2 className="headline">{room.title}</h2>
                <p className="mt-6 max-w-[34ch] text-[18px] text-mute">{room.text}</p>
              </Reveal>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap pb-28 md:pb-44">
        <div className="hairline flex flex-col items-start gap-8 pt-14 md:flex-row md:items-end md:justify-between">
          <p className="headline max-w-[14ch]">Come and breathe here.</p>
          <Link href="/retreats" className="btn btn-ink">Join a Retreat</Link>
        </div>
      </section>
    </>
  );
}
