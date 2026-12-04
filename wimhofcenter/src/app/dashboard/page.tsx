import Link from "next/link";
import { CopyCode } from "./copy-code";
import { StatusPill } from "@/components/status-pill";
import { requireInstructor } from "@/lib/auth";
import { formatShortRange, seatsLabel } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const viewer = await requireInstructor();
  const supabase = await createClient();
  const [{ data: retreats }, { data: codes }] = await Promise.all([
    supabase
      .from("retreats")
      .select("id, slug, title, starts_on, ends_on, capacity, seats_taken, waitlist_count, status, review_note")
      .eq("instructor_id", viewer.id)
      .order("starts_on", { ascending: false }),
    supabase.from("referral_codes").select("code, used_at").eq("instructor_id", viewer.id).order("created_at"),
  ]);

  return (
    <div className="grid gap-20 lg:grid-cols-12 lg:gap-12">
      <section className="lg:col-span-8">
        <div className="mb-8 flex items-end justify-between gap-6">
          <h1 className="headline">Your retreats</h1>
          <Link href="/dashboard/retreats/new" className="btn btn-ink btn-sm mb-2">New retreat</Link>
        </div>
        <div className="hairline">
          {(retreats ?? []).length === 0 ? (
            <div className="py-12 text-mute">
              <p>No retreat yet. Choose your days in the house calendar, then create the retreat.</p>
              <Link href="/dashboard/calendar" className="arrow-link mt-6 text-ink">
                Open the house calendar <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : (
            retreats!.map((r) => (
              <Link
                key={r.id}
                href={`/dashboard/retreats/${r.id}`}
                className="grid grid-cols-12 items-baseline gap-3 border-b border-line py-6 hover:bg-ink/[0.02]"
              >
                <span className="meta col-span-12 text-mute sm:col-span-3">{formatShortRange(r.starts_on, r.ends_on)} {r.starts_on.slice(0, 4)}</span>
                <span className="col-span-12 font-serif text-[1.6rem] leading-tight sm:col-span-5">{r.title}</span>
                <span className="col-span-6 sm:col-span-2"><StatusPill status={r.status} /></span>
                <span className="meta col-span-6 text-right text-mute sm:col-span-2">
                  {r.status === "approved" ? `${r.seats_taken}/${r.capacity}` : seatsLabel(r.capacity, 0).replace(" left", "")}
                </span>
                {r.status === "rejected" && r.review_note ? (
                  <span className="col-span-12 text-[14px] text-mute">House: {r.review_note}</span>
                ) : null}
              </Link>
            ))
          )}
        </div>
      </section>

      <aside className="lg:col-span-4">
        <h2 className="title mb-3">Your invitations</h2>
        <p className="mb-8 text-[15px] text-mute">
          Three codes to pass on. Each lets one instructor apply, even before Level 2. Choose well.
        </p>
        <ul className="hairline">
          {(codes ?? []).map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-4 border-b border-line py-4">
              <span className={`meta text-[15px] ${c.used_at ? "text-mute line-through" : ""}`}>{c.code}</span>
              {c.used_at ? <span className="pill" data-tone="off">Used</span> : <CopyCode code={c.code} />}
            </li>
          ))}
        </ul>
        <Link href={`/instructors/${viewer.instructor?.slug}`} className="arrow-link mt-12 text-[15px]">
          Your public profile <span aria-hidden="true">→</span>
        </Link>
      </aside>
    </div>
  );
}
