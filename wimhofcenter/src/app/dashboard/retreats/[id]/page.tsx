import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { requireInstructor } from "@/lib/auth";
import { addDays, formatDateTime, formatRange, todayIso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { withdrawRetreat } from "../../actions";
import { RetreatForm } from "../../retreat-form";
import { getBeds } from "@/lib/queries";

export default async function DashboardRetreatPage({ params, searchParams }: PageProps<"/dashboard/retreats/[id]">) {
  const viewer = await requireInstructor();
  const { id } = await params;
  const { saved } = await searchParams;
  const supabase = await createClient();
  const { data: retreat } = await supabase
    .from("retreats")
    .select("id, slug, title, starts_on, ends_on, duration_days, capacity, price_cents, currency, summary, description, program, status, seats_taken, waitlist_count, review_note")
    .eq("id", id)
    .eq("instructor_id", viewer.id)
    .maybeSingle();
  if (!retreat) notFound();

  const { data: people } = await supabase
    .from("registrations")
    .select("id, full_name, email, phone, status, created_at")
    .eq("retreat_id", retreat.id)
    .neq("status", "cancelled")
    .order("created_at");
  const confirmed = (people ?? []).filter((p) => p.status === "confirmed");
  const waiting = (people ?? []).filter((p) => p.status === "waitlisted");

  return (
    <div className="grid gap-20">
      <header>
        <Link href="/dashboard" className="eyebrow mb-6 inline-block text-mute">← Overview</Link>
        <div className="flex flex-wrap items-center gap-4">
          <StatusPill status={retreat.status} />
          <span className="meta text-mute">{formatRange(retreat.starts_on, retreat.ends_on)}</span>
        </div>
        <h1 className="headline mt-6">{retreat.title}</h1>
        {saved ? (
          <p className="notice mt-8" role="status">
            {saved === "draft" ? "Saved as draft. Your days are held in the house." : "Sent to the house for review. Your days are held."}
          </p>
        ) : null}
        {retreat.status === "rejected" && retreat.review_note ? (
          <p className="notice mt-8">The house: {retreat.review_note}</p>
        ) : null}
        <div className="mt-8 flex flex-wrap gap-6 text-[15px]">
          <Link href={`/retreats/${retreat.slug}`} className="arrow-link">
            {retreat.status === "approved" ? "View public page" : "Preview"} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="title">Participants</h2>
          <p className="meta text-mute">{retreat.seats_taken}/{retreat.capacity} · {retreat.waitlist_count} waiting</p>
        </div>
        {confirmed.length + waiting.length === 0 ? (
          <p className="hairline py-8 text-mute">No one has joined yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table min-w-[640px]">
              <thead>
                <tr><th>#</th><th>Name</th><th>E-mail</th><th>Phone</th><th>Status</th><th>Joined</th></tr>
              </thead>
              <tbody>
                {[...confirmed, ...waiting].map((p, i) => (
                  <tr key={p.id}>
                    <td className="meta text-mute">{i + 1}</td>
                    <td>{p.full_name}</td>
                    <td><a className="link" href={`mailto:${p.email}`}>{p.email}</a></td>
                    <td><a className="link" href={`tel:${p.phone.replace(/\s/g, "")}`}>{p.phone}</a></td>
                    <td><StatusPill status={p.status} /></td>
                    <td className="meta text-mute">{formatDateTime(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="max-w-4xl">
        <h2 className="title mb-10">Details</h2>
        <RetreatForm minDate={addDays(todayIso(), 1)} initial={retreat} beds={await getBeds()} />
      </section>

      {retreat.status !== "approved" && retreat.status !== "cancelled" ? (
        <section className="hairline pt-10">
          <form action={withdrawRetreat}>
            <input type="hidden" name="id" value={retreat.id} />
            <ConfirmButton
              question={retreat.status === "draft" ? "Delete this draft and free its days?" : "Withdraw this retreat and free its days in the house?"}
            >
              {retreat.status === "draft" ? "Delete draft" : "Withdraw retreat"}
            </ConfirmButton>
          </form>
        </section>
      ) : null}
    </div>
  );
}
