import Link from "next/link";
import { CopyCode } from "./copy-code";
import { LeadForm } from "./lead-form";
import { joinWeekend, leaveWeekend } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/form-bits";
import { StatusPill } from "@/components/status-pill";
import { PlacesMeter, WeekendPill, placesText } from "@/components/weekends";
import { requireInstructor } from "@/lib/auth";
import { euros, formatWeekend, todayIso } from "@/lib/format";
import { getDb } from "@/lib/db";
import { instructorWeekends } from "@/lib/db/views";

function When({ starts_on }: { starts_on: string }) {
  return (
    <div>
      <p className="font-serif text-[1.9rem] leading-none">{formatWeekend(starts_on)}</p>
      <p className="meta mt-2 text-mute">Thu – Sun · {starts_on.slice(0, 4)}</p>
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ led?: string }> }) {
  const viewer = await requireInstructor();
  const { led } = await searchParams;
  const db = await getDb();
  const today = todayIso();
  const { toLead, toJoin, mine } = instructorWeekends(db, viewer.id, today);
  const ledNow = led ? mine.find((w) => w.starts_on === led && w.role === "lead") : undefined;
  const codes = db.codes.filter((c) => c.instructor_id === viewer.id).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));

  return (
    <div className="grid gap-20 lg:grid-cols-12 lg:gap-12">
      <div className="flex flex-col gap-20 lg:col-span-8">
        <section aria-labelledby="to-lead">
          <h1 id="to-lead" className="headline">Weekends to lead</h1>
          <p className="mt-4 max-w-[52ch] text-[15px] text-mute">
            These weekends are full and need an instructor. The first to take one on leads it and sets the price; the
            participants are then asked to pay. You also get an e-mail when a weekend fills.
          </p>
          <div className="hairline mt-8">
            {toLead.length === 0 ? (
              <p className="py-10 text-mute">No full weekend is waiting for an instructor right now.</p>
            ) : (
              toLead.map((w) => (
                <article key={w.slug} className="grid gap-6 border-b border-line py-8 md:grid-cols-12">
                  <div className="md:col-span-5">
                    <When starts_on={w.starts_on} />
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <PlacesMeter weekend={w} />
                      <span className="meta text-[13px] text-mute">{w.taken} participants{w.waitlist ? ` · ${w.waitlist} waiting` : ""}</span>
                    </div>
                  </div>
                  <div className="md:col-span-7">
                    <LeadForm retreatId={w.retreat_id!} label={formatWeekend(w.starts_on, true)} />
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        {toJoin.length ? (
          <section aria-labelledby="to-join">
            <h2 id="to-join" className="title">Join a team</h2>
            <p className="mt-3 max-w-[52ch] text-[15px] text-mute">Three instructors a weekend: the lead and two more.</p>
            <div className="hairline mt-6">
              {toJoin.map((w) => (
                <article key={w.slug} className="flex flex-wrap items-center justify-between gap-6 border-b border-line py-6">
                  <When starts_on={w.starts_on} />
                  <p className="text-[15px] text-mute">
                    Led by <span className="text-ink">{w.lead?.display_name}</span> · {w.team_open} {w.team_open === 1 ? "place" : "places"} in the team
                  </p>
                  <form action={joinWeekend}>
                    <input type="hidden" name="retreat_id" value={w.retreat_id!} />
                    <SubmitButton className="btn btn-line btn-sm" pendingLabel="Joining…">Join the team</SubmitButton>
                  </form>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section aria-labelledby="mine">
          <h2 id="mine" className="title scroll-mt-28">Your weekends</h2>
          {ledNow ? (
            <div className="notice mt-6" role="status">
              You lead {formatWeekend(ledNow.starts_on)}. The participants are asked to pay; add your team below or let instructors join.
            </div>
          ) : null}
          <div className="hairline mt-6">
            {mine.length === 0 ? (
              <p className="py-10 text-mute">Weekends you lead or teach on appear here, with their participants.</p>
            ) : (
              mine.map((w) => (
                <article key={w.slug} className="border-b border-line py-8">
                  <div className="flex flex-wrap items-start justify-between gap-6">
                    <When starts_on={w.starts_on} />
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="pill" data-tone="ink">{w.role === "lead" ? "You lead" : "In the team"}</span>
                      <WeekendPill weekend={w} />
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] text-mute">
                    {placesText(w)} · {w.price_cents ? `${euros(w.price_cents, w.currency)} per participant` : "free"}
                    {w.lead && w.role !== "lead" ? ` · led by ${w.lead.display_name}` : ""}
                    {w.team.length ? ` · team: ${w.team.map((t) => t.display_name).join(", ")}` : ""}
                  </p>
                  <details className="mt-5">
                    <summary className="cursor-pointer text-[15px] underline decoration-1 underline-offset-4">
                      {w.participants.length} participants
                    </summary>
                    <ul className="mt-4">
                      {w.participants.map((p) => (
                        <li key={p.id} className="grid grid-cols-12 gap-2 border-t border-line py-3 text-[14px]">
                          <span className="col-span-12 sm:col-span-4">{p.full_name}</span>
                          <a href={`mailto:${p.email}`} className="link col-span-12 truncate text-mute sm:col-span-4">{p.email}</a>
                          <a href={`tel:${p.phone.replace(/[^+0-9]/g, "")}`} className="col-span-6 text-mute sm:col-span-2">{p.phone}</a>
                          <span className="col-span-6 text-right sm:col-span-2">
                            <StatusPill status={p.status === "waitlisted" ? "waitlisted" : p.paid_status} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                  {w.role === "team" && w.starts_on > today ? (
                    <form action={leaveWeekend} className="mt-5">
                      <input type="hidden" name="retreat_id" value={w.retreat_id!} />
                      <ConfirmButton question={`Leave the team of ${formatWeekend(w.starts_on)}?`}>Leave the team</ConfirmButton>
                    </form>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <aside className="lg:col-span-4">
        <h2 className="title mb-3">Your invitations</h2>
        <p className="mb-8 text-[15px] text-mute">
          Three codes to pass on. Each lets one instructor apply, even before Level 2. Choose well.
        </p>
        <ul className="hairline">
          {codes.map((c) => (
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
