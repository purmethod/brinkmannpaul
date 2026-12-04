import type { Metadata } from "next";
import { Reveal } from "@/components/reveal";
import { formatPrice } from "@/lib/format";
import { getPlaqueSpots, getPlaqueWall } from "@/lib/queries";
import { IdeaForm, PlaceForm, SupportForm } from "./build-forms";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Help build the center",
  description: "Bring an idea, support the build, or leave your name on the house: a wooden plaque at the entrance, on the door or along the stairs.",
};

const PARTS = [
  { n: "01", id: "idea", title: "Share an idea" },
  { n: "02", id: "support", title: "Support the build" },
  { n: "03", id: "place", title: "A place on the house" },
];

export default async function BuildPage() {
  const [spots, wall] = await Promise.all([getPlaqueSpots(), getPlaqueWall()]);
  const price = spots[0]?.price_cents ?? 100000;
  const left = spots.reduce((n, s) => n + s.places_left, 0);
  const total = spots.reduce((n, s) => n + s.places, 0);

  return (
    <>
      <section className="wrap pt-36 md:pt-48">
        <p className="eyebrow rise mb-8 text-mute">Help build the center</p>
        <h1 className="display rise max-w-[10ch]" style={{ ["--rise-delay" as string]: "0.15s" }}>Build it with us.</h1>
        <p className="lede rise mt-10 max-w-[30ch] text-mute md:mt-14" style={{ ["--rise-delay" as string]: "0.3s" }}>
          The house grows with the people who believe in it. Bring an idea, support the build, or leave your name on the house.
        </p>
        <nav aria-label="On this page" className="rise mt-16 grid md:mt-24 md:grid-cols-3" style={{ ["--rise-delay" as string]: "0.45s" }}>
          {PARTS.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="group flex items-baseline gap-5 border-t border-line py-6 md:pr-8">
              <span className="meta text-mute">{p.n}</span>
              <span className="title transition-opacity group-hover:opacity-60">{p.title}</span>
              <span aria-hidden="true" className="ml-auto text-mute transition-transform group-hover:translate-y-0.5">↓</span>
            </a>
          ))}
        </nav>
      </section>

      {/* 01 · ideas */}
      <section id="idea" aria-labelledby="idea-title" className="wrap scroll-mt-24 py-24 md:py-36">
        <div className="grid gap-12 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <p className="meta mb-6 text-mute">01</p>
            <h2 id="idea-title" className="headline max-w-[10ch]">Share an idea</h2>
            <p className="mt-8 max-w-[34ch] text-[18px] leading-[1.65] text-mute">
              A ritual, a room, a detail the house should have. Write it here, or under one of the videos.
            </p>
          </Reveal>
          <div className="min-w-0 md:col-span-6 md:col-start-7">
            <IdeaForm />
          </div>
        </div>
      </section>

      {/* 02 · support */}
      <section id="support" aria-labelledby="support-title" className="scroll-mt-24 bg-mist/60">
        <div className="wrap grid gap-12 py-24 md:grid-cols-12 md:py-36">
          <Reveal className="md:col-span-5">
            <p className="meta mb-6 text-mute">02</p>
            <h2 id="support-title" className="headline max-w-[10ch]">Support the build</h2>
            <p className="mt-8 max-w-[34ch] text-[18px] leading-[1.65] text-mute">
              Every amount goes into the house. Choose what feels right, and pay in a minute through Stripe.
            </p>
          </Reveal>
          <div className="min-w-0 md:col-span-6 md:col-start-7 md:self-end">
            <SupportForm />
          </div>
        </div>
      </section>

      {/* 03 · a place on the house */}
      <section id="place" aria-labelledby="place-title" className="wrap scroll-mt-24 py-24 md:py-36">
        <div className="mb-16 grid gap-10 md:mb-20 md:grid-cols-12">
          <Reveal className="md:col-span-6">
            <p className="meta mb-6 text-mute">03</p>
            <h2 id="place-title" className="headline max-w-[12ch]">A place on the house</h2>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-5 md:col-start-8 md:self-end">
            <p className="text-[18px] leading-[1.65] text-mute">
              Small wooden plaques at the entrance, on the door and along the stairs. One name or one line, seen by everyone
              who walks in. {formatPrice(price)} a place.{" "}
              {left > 0 ? `${left} of ${total} places are still free.` : "Every place is taken."}
            </p>
          </Reveal>
        </div>
        <PlaceForm spots={spots} />

        {wall.length > 0 ? (
          <div className="mt-28 md:mt-36">
            <p className="eyebrow mb-8 text-mute">On the house</p>
            <ul className="hairline grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {wall.map((w, i) => (
                <li key={i} className="flex items-baseline justify-between gap-6 border-b border-line py-4">
                  <span className="font-serif text-[1.35rem] uppercase leading-tight tracking-[0.08em]">{w.inscription}</span>
                  <span className="meta shrink-0 text-[12px] text-mute">{w.spot_label}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </>
  );
}
