import Link from "next/link";
import { formatPrice, formatShortRange, seatsLabel } from "@/lib/format";

type Row = {
  slug: string;
  title: string;
  starts_on: string;
  ends_on: string | null;
  capacity: number;
  seats_taken: number;
  price_cents: number;
  currency: string;
  instructor?: { display_name: string } | null;
};

/** One line per retreat: date · title · instructor · places · price · book. */
export function RetreatRow({ retreat, today }: { retreat: Row; today?: string }) {
  const full = retreat.seats_taken >= retreat.capacity;
  const running = today ? retreat.starts_on <= today : false;
  const year = retreat.starts_on.slice(0, 4);
  return (
    <article className="group relative grid grid-cols-12 items-baseline gap-x-4 gap-y-2 border-b border-line py-7 md:py-9">
      <span className="meta col-span-12 text-mute md:col-span-2">
        {formatShortRange(retreat.starts_on, retreat.ends_on)} <span className="opacity-60">{year}</span>
      </span>
      <h3 className="title col-span-12 transition-transform duration-700 ease-[var(--ease-calm)] group-hover:translate-x-2 md:col-span-4">
        {/* the whole row opens the retreat */}
        <Link href={`/retreats/${retreat.slug}`} className="after:absolute after:inset-0 after:content-['']">
          {retreat.title}
        </Link>
      </h3>
      <span className="col-span-6 text-[15px] text-mute md:col-span-2">{retreat.instructor?.display_name}</span>
      <span className="meta col-span-6 text-right md:col-span-2 md:text-left">
        <span className={full || running ? "text-mute" : ""}>
          {running ? "In the house now" : seatsLabel(retreat.capacity, retreat.seats_taken)}
        </span>
      </span>
      <span className="meta col-span-6 md:col-span-1">{formatPrice(retreat.price_cents, retreat.currency)}</span>
      <span className="col-span-6 text-right md:col-span-1">
        {running ? null : (
          <Link
            href={`/retreats/${retreat.slug}#join`}
            className="arrow-link relative z-10 text-[15px] underline decoration-line decoration-1 underline-offset-[6px] hover:decoration-ink"
            aria-label={`${full ? "Join the waitlist for" : "Book"} ${retreat.title}`}
          >
            {full ? "Waitlist" : "Book"} <span aria-hidden="true">→</span>
          </Link>
        )}
      </span>
    </article>
  );
}
