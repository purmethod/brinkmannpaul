import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/form-bits";
import { StatusPill } from "@/components/status-pill";
import { formatPrice, formatRange, plural, todayIso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { approveRetreat, cancelRetreat, rejectRetreat } from "../actions";

export default async function AdminRetreatsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("retreats")
    .select("id, slug, title, starts_on, ends_on, duration_days, capacity, seats_taken, waitlist_count, price_cents, currency, summary, status, submitted_at, instructor:instructors(display_name)")
    .order("starts_on");
  const today = todayIso();
  const review = (data ?? []).filter((r) => r.status === "pending");
  const live = (data ?? []).filter((r) => r.status === "approved" && (r.ends_on ?? r.starts_on) >= today);
  const rest = (data ?? []).filter((r) => !review.includes(r) && !live.includes(r) && r.status !== "draft");

  return (
    <div className="grid gap-20">
      <section>
        <h1 className="headline mb-8">In review</h1>
        {review.length === 0 ? (
          <p className="hairline py-8 text-mute">Nothing waits for your approval.</p>
        ) : (
          <div className="hairline">
            {review.map((r) => (
              <article key={r.id} className="grid gap-6 border-b border-line py-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <p className="meta mb-2 text-mute">{formatRange(r.starts_on, r.ends_on)} · {plural(r.duration_days, "day")}</p>
                  <Link href={`/retreats/${r.slug}`} className="title hover:underline hover:decoration-1 hover:underline-offset-4">{r.title}</Link>
                  <p className="mt-2 text-[15px] text-mute">
                    {r.instructor?.display_name} · {r.capacity} places · {formatPrice(r.price_cents, r.currency)}
                  </p>
                  {r.summary ? <p className="mt-3 max-w-[60ch] text-[15px]">{r.summary}</p> : null}
                </div>
                <div className="flex flex-col gap-3 lg:col-span-4 lg:col-start-9">
                  <form action={approveRetreat}>
                    <input type="hidden" name="id" value={r.id} />
                    <SubmitButton className="btn btn-ink w-full" pendingLabel="Publishing…">Approve · make public</SubmitButton>
                  </form>
                  <form action={rejectRetreat} className="flex flex-col gap-3">
                    <input type="hidden" name="id" value={r.id} />
                    <input className="input !min-h-11 !text-[15px]" name="note" placeholder="Note to the instructor (optional)" maxLength={500} />
                    <SubmitButton className="btn btn-line w-full" pendingLabel="…">Send back</SubmitButton>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="title mb-6">Public</h2>
        <div className="hairline">
          {live.length === 0 ? <p className="py-8 text-mute">No public retreat ahead.</p> : null}
          {live.map((r) => (
            <div key={r.id} className="grid grid-cols-12 items-center gap-3 border-b border-line py-5">
              <span className="meta col-span-12 text-mute sm:col-span-3">{formatRange(r.starts_on, r.ends_on)}</span>
              <Link href={`/admin/registrations?retreat=${r.id}`} className="col-span-12 font-serif text-[1.5rem] leading-tight hover:underline sm:col-span-4">{r.title}</Link>
              <span className="col-span-4 text-[15px] text-mute sm:col-span-2">{r.instructor?.display_name}</span>
              <span className="meta col-span-4 sm:col-span-1">{r.seats_taken}/{r.capacity}{r.waitlist_count ? ` +${r.waitlist_count}` : ""}</span>
              <form action={cancelRetreat} className="col-span-4 text-right sm:col-span-2">
                <input type="hidden" name="id" value={r.id} />
                <ConfirmButton question={`Cancel ${r.title}? Everyone registered receives an e-mail.`}>Cancel</ConfirmButton>
              </form>
            </div>
          ))}
        </div>
      </section>

      {rest.length ? (
        <section>
          <h2 className="eyebrow mb-4 text-mute">Past, declined, cancelled</h2>
          <div className="hairline">
            {rest.map((r) => (
              <div key={r.id} className="grid grid-cols-12 items-center gap-3 border-b border-line py-4 text-mute">
                <span className="meta col-span-12 sm:col-span-3">{formatRange(r.starts_on, r.ends_on)}</span>
                <span className="col-span-8 sm:col-span-6">{r.title} · {r.instructor?.display_name}</span>
                <span className="col-span-4 text-right sm:col-span-3"><StatusPill status={r.status} /></span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
