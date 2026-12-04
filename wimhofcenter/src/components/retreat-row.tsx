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

/** One line per retreat: date · title · instructor · places · price. */
export function RetreatRow({ retreat }: { retreat: Row }) {
  const full = retreat.seats_taken >= retreat.capacity;
  const year = retreat.starts_on.slice(0, 4);
  return (
    <Link
      href={`/retreats/${retreat.slug}`}
      className="group grid grid-cols-12 items-baseline gap-x-4 gap-y-2 border-b border-line py-7 transition-colors md:py-9"
    >
      <span className="meta col-span-12 text-mute md:col-span-2">
        {formatShortRange(retreat.starts_on, retreat.ends_on)} <span className="opacity-60">{year}</span>
      </span>
      <span className="title col-span-12 transition-transform duration-700 ease-[var(--ease-calm)] group-hover:translate-x-2 md:col-span-5">
        {retreat.title}
      </span>
      <span className="col-span-6 text-[15px] text-mute md:col-span-2">{retreat.instructor?.display_name}</span>
      <span className="meta col-span-6 text-right md:col-span-2 md:text-left">
        <span className={full ? "text-mute" : ""}>{seatsLabel(retreat.capacity, retreat.seats_taken)}</span>
      </span>
      <span className="meta col-span-12 md:col-span-1 md:text-right">{formatPrice(retreat.price_cents, retreat.currency)}</span>
    </Link>
  );
}
