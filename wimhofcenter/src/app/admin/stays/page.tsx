import { StatusPill } from "@/components/status-pill";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { stayBeds, stayIsTaken } from "@/lib/db/rules";
import { formatDateTime, formatDay, formatPrice, todayIso } from "@/lib/format";
import { CheckPayments } from "../build/build-admin-forms";

/** Stays in the house, a month or longer: who, from when to when, paid. */
export default async function AdminStaysPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const db = await getDb();
  const today = todayIso();
  const nowMs = Date.parse(new Date().toISOString());
  const stays = db.stays
    .filter((x) => x.status === "paid" || x.status === "cancelled" || stayIsTaken(x, nowMs))
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  const paid = stays.filter((x) => x.status === "paid");
  const here = paid.filter((x) => x.starts_on <= today && today < x.ends_on);
  const ahead = paid.filter((x) => x.starts_on > today);

  const tiles = [
    { label: "In the house now", value: `${here.length} of ${stayBeds(db)}` },
    { label: "Arriving", value: String(ahead.length) },
    { label: "Paid in all", value: formatPrice(paid.reduce((n, x) => n + x.amount_cents, 0)) },
  ];

  return (
    <div className="grid gap-24">
      <h1 className="sr-only">Stays</h1>
      <section className="grid grid-cols-1 gap-px overflow-hidden bg-line sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="flex min-h-40 flex-col justify-between bg-paper p-5 md:min-h-52 md:p-7">
            <span className="eyebrow text-mute">{t.label}</span>
            <span className="font-serif text-[clamp(2.4rem,6vw,4.5rem)] leading-none">{t.value}</span>
          </div>
        ))}
      </section>

      <section aria-labelledby="stays-title" className="min-w-0">
        <h2 id="stays-title" className="title mb-2">Stays</h2>
        <p className="mb-8 max-w-[60ch] text-[15px] text-mute">
          A month or longer, booked and paid on /live. Each guest gets a mail when the payment is through; write to them
          yourself before they arrive. To cancel one, refund the payment in Stripe.
        </p>
        <div className="mb-10">
          <CheckPayments />
        </div>
        <div className="hairline">
          {stays.length === 0 ? (
            <p className="py-8 text-mute">No stay booked yet.</p>
          ) : (
            stays.map((x) => (
              <article key={x.id} className="grid gap-4 border-b border-line py-7 md:grid-cols-12" data-stay={x.email}>
                <div className="md:col-span-5">
                  <div className="mb-3">
                    <StatusPill status={x.status} />
                  </div>
                  <p className="text-[16px]">{x.full_name}</p>
                  <a className="link text-[15px] text-mute" href={`mailto:${x.email}`}>{x.email}</a>
                </div>
                <div className="md:col-span-7">
                  <p className="text-[16px]">
                    {formatDay(x.starts_on)} to {formatDay(x.ends_on)}
                  </p>
                  <p className="meta mt-2 text-[12px] text-mute">
                    {x.months} month{x.months === 1 ? "" : "s"} · {formatPrice(x.amount_cents, x.currency.toUpperCase())}
                    {x.paid_at ? ` · paid ${formatDateTime(x.paid_at)}` : ""}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
