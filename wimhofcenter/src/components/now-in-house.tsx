import Link from "next/link";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { formatDay, formatRange, seatsLabel } from "@/lib/format";
import type { PublicRetreat } from "@/lib/queries";

type R = PublicRetreat;

/** Who is in the house today, or who arrives next. */
export function NowInHouse({ now, next }: { now: R | null; next: R | null }) {
  const r = now ?? next;
  if (!r || !r.instructor) return null;
  const first = r.instructor.display_name.split(" ")[0];

  return (
    <div className="grid items-end gap-10 md:grid-cols-12 md:gap-12">
      {r.instructorPhoto ? (
        <Reveal className="aspect-[4/5] overflow-hidden md:col-span-5">
          <Picture src={r.instructorPhoto} alt={r.instructor.display_name} />
        </Reveal>
      ) : null}
      <Reveal delay={0.1} className={r.instructorPhoto ? "md:col-span-6 md:col-start-7" : "md:col-span-8"}>
        <p className="eyebrow mb-8 flex items-center gap-3 text-mute">
          {now ? (
            <span aria-hidden="true" className="relative flex h-3 w-3 items-center justify-center">
              <span className="breath absolute inset-0 rounded-full bg-glacier" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-ink" />
            </span>
          ) : null}
          {now ? "Now in the house" : "The house is quiet today · next to arrive"}
        </p>
        <h2 className="headline">{r.instructor.display_name}</h2>
        <p className="lede mt-6 max-w-[26ch] text-mute">
          {now ? (
            <>
              leads <span className="text-ink">{r.title}</span>, until {formatDay(r.ends_on ?? r.starts_on)}.
            </>
          ) : (
            <>
              arrives {formatDay(r.starts_on)} for <span className="text-ink">{r.title}</span>.
            </>
          )}
        </p>
        <dl className="hairline mt-10 grid grid-cols-2">
          <div className="py-5 pr-4">
            <dt className="eyebrow mb-2 text-mute">Dates</dt>
            <dd className="meta text-[15px]">{formatRange(r.starts_on, r.ends_on)}</dd>
          </div>
          <div className="py-5 pr-4">
            <dt className="eyebrow mb-2 text-mute">{now ? "Level" : "Places"}</dt>
            <dd className="meta text-[15px]">
              {now ? `WHM Level ${r.instructor.cert_level}` : seatsLabel(r.capacity, r.seats_taken)}
            </dd>
          </div>
        </dl>
        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
          <Link href={`/instructors/${r.instructor.slug}`} className="arrow-link text-[15px]">
            Meet {first} <span aria-hidden="true">→</span>
          </Link>
          {now ? null : (
            <Link href={`/retreats/${r.slug}#join`} className="arrow-link text-[15px]">
              Book this retreat <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </Reveal>
    </div>
  );
}
