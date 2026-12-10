import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { teaches } from "@/lib/db/views";
import { getInstructors } from "@/lib/queries";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Instructors",
  description: "The instructors who lead the weekends at the Wim Hof Center, where the method was born.",
};

export default async function InstructorsPage() {
  const instructors = await getInstructors();
  return (
    <>
      <section className="wrap pt-36 md:pt-48">
        <p className="eyebrow rise mb-8 text-mute">The instructors of the house</p>
        <h1 className="display rise" style={{ ["--rise-delay" as string]: "0.15s" }}>Instructors</h1>
        <p className="lede rise mt-10 max-w-[28ch] text-mute md:mt-14" style={{ ["--rise-delay" as string]: "0.3s" }}>
          They lead the weekends at the place where the method was born.
        </p>
        <Link href="/apply" className="arrow-link rise mt-8 inline-flex text-[16px]" style={{ ["--rise-delay" as string]: "0.4s" }}>
          Teach here <span aria-hidden="true">→</span>
        </Link>
      </section>
      <section className="wrap py-16 md:py-24">
        {instructors.length === 0 ? (
          <p className="hairline py-16 text-mute">The first instructors of the house are being chosen.</p>
        ) : (
          <ul className="grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {instructors.map((i, n) => (
              <Reveal as="li" key={i.id} delay={(n % 3) * 0.1}>
                <Link href={`/instructors/${i.slug}`} className={`group block ${i.photo ? "" : "hairline pt-6"}`}>
                  {i.photo ? (
                    <div className="mb-5 aspect-[4/5] overflow-hidden">
                      <div className="h-full w-full transition-transform duration-[1400ms] ease-[var(--ease-calm)] group-hover:scale-[1.03]">
                        <Picture src={i.photo} alt={i.display_name} />
                      </div>
                    </div>
                  ) : null}
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="title">{i.display_name}</p>
                    <p className="meta shrink-0 text-mute">{teaches(i)}</p>
                  </div>
                  <p className="mt-1 text-[15px] text-mute">{[i.country, i.headline].filter(Boolean).join(" · ")}</p>
                  {i.photo ? null : (
                    <span className="arrow-link mt-6 text-[15px]">
                      Meet {i.display_name.split(" ")[0]} <span aria-hidden="true">→</span>
                    </span>
                  )}
                </Link>
              </Reveal>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
