import Link from "next/link";
import { CopyCode } from "./copy-code";
import { siteUrl } from "@/lib/env";
import { JoinForm, LeadForm } from "./lead-form";
import { leaveWeekend } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { PlacesMeter, WeekendPill, freeText } from "@/components/weekends";
import { requireInstructor } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatWeekend, todayIso } from "@/lib/format";
import { instructorOf, leadsWeekends, userById } from "@/lib/db/rules";
import { mailConfigured } from "@/lib/outbox";
import { hasPassword } from "@/lib/password";
import { instructorWeekends, profileReady } from "@/lib/db/views";
import { mailEveryone } from "@/lib/mailto";

function When({ starts_on }: { starts_on: string }) {
  return (
    <div>
      <p className="font-serif text-[1.9rem] leading-none">{formatWeekend(starts_on)}</p>
      <p className="meta mt-2 text-mute">Thu – Sun · {starts_on.slice(0, 4)}</p>
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ led?: string; joined?: string }> }) {
  const viewer = await requireInstructor();
  const { led, joined } = await searchParams;
  const db = await getDb();
  const today = todayIso();
  const { toLead, toJoin, mine } = instructorWeekends(db, viewer.id, today);
  const ledNow = led ? mine.find((w) => w.starts_on === led && w.role === "lead") : undefined;
  const joinedNow = joined ? mine.find((w) => w.starts_on === joined && w.role !== "lead") : undefined;
  const codes = db.codes.filter((c) => c.instructor_id === viewer.id).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const me = instructorOf(db, viewer.id);
  // a yoga teacher joins a weekend a Wim Hof Method instructor leads; the admin may lead too
  const lead = viewer.role === "admin" || !me || leadsWeekends(me);
  const needsPassword = !hasPassword(userById(db, viewer.id)?.password) && !mailConfigured();

  return (
    <div className="grid gap-20 lg:grid-cols-12 lg:gap-12">
      <div className="flex flex-col gap-20 lg:col-span-8">
        {me && !profileReady(me) ? (
          <div className="notice flex flex-col items-start gap-5" role="status">
            <p>
              Your profile is not on the website yet. Add a few lines about how you teach, and a photo if you have one:
              that is how participants meet you.
            </p>
            <Link href="/dashboard/profile" className="btn btn-ink btn-sm">Complete your profile</Link>
          </div>
        ) : null}
        {needsPassword ? (
          <div className="notice" role="status">
            This device knows you. To come back from another phone or computer,{" "}
            <Link href="/dashboard/profile#password" className="link">set a password</Link>.
          </div>
        ) : null}
        {lead ? (
          <section aria-labelledby="to-lead">
            <h1 id="to-lead" className="headline">Weekends to lead</h1>
            <p className="mt-4 max-w-[52ch] text-[15px] text-mute">
              These weekends are full and need an instructor. The first to take one on leads it. You get an e-mail
              whenever a weekend fills.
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
        ) : null}
        {lead ? null : (
          <section aria-labelledby="to-join">
            <h1 id="to-join" className="headline">Weekends to join</h1>
            <p className="mt-4 max-w-[52ch] text-[15px] text-mute">
              A Wim Hof Method instructor leads every weekend; you teach in the team, never alone. Once one has taken a full
              weekend on, it shows here, and you get an e-mail.
            </p>
            <div className="hairline mt-8">
              {toJoin.length === 0 ? (
                <p className="py-10 text-mute">No weekend has room in its team right now.</p>
              ) : (
                toJoin.map((w) => (
                  <article key={w.slug} className="grid gap-6 border-b border-line py-8 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <When starts_on={w.starts_on} />
                      <p className="meta mt-4 text-[13px] text-mute">
                        {w.taken} participants{w.lead ? ` · led by ${w.lead.display_name}` : ""}
                      </p>
                    </div>
                    <div className="md:col-span-7">
                      <JoinForm retreatId={w.retreat_id!} label={formatWeekend(w.starts_on, true)} />
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        )}

        <section aria-labelledby="mine">
          <h2 id="mine" className="title scroll-mt-28">Your weekends</h2>
          {ledNow ? (
            <div className="notice mt-6" role="status">
              You lead {formatWeekend(ledNow.starts_on)}.
            </div>
          ) : null}
          {joinedNow ? (
            <div className="notice mt-6" role="status">
              You are in the team of {formatWeekend(joinedNow.starts_on)}.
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
                      <WeekendPill weekend={w} inner />
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] text-mute">
                    {freeText(w)}
                    {w.lead && w.role !== "lead" ? ` · led by ${w.lead.display_name}` : ""}
                    {w.team.length ? ` · team: ${w.team.map((t) => t.display_name).join(", ")}` : ""}
                  </p>
                  {w.starts_on >= today ? (
                    <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
                      <a className="link" href={`/retreats/${w.slug}/calendar.ics`}>Add to calendar</a>
                      {(() => {
                        const everyone = mailEveryone(
                          w.participants.filter((p) => p.status === "confirmed").map((p) => p.email),
                          `Your weekend at the Wim Hof Center, ${formatWeekend(w.starts_on, true)}`,
                        );
                        return everyone ? <a className="link" href={everyone}>Write to everyone</a> : null;
                      })()}
                    </p>
                  ) : null}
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
          Three invitation links to pass on to instructors you trust. With one, they are in at once, without waiting for the house.
        </p>
        <ul className="hairline">
          {codes.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-4 border-b border-line py-4">
              <span className={`meta text-[15px] ${c.used_at ? "text-mute line-through" : ""}`}>{c.code}</span>
              {c.used_at ? <span className="pill" data-tone="off">Used</span> : <CopyCode text={`${siteUrl()}/apply?code=${c.code}`} />}
            </li>
          ))}
        </ul>
        <Link href={`/instructors/${viewer.instructor?.slug}`} className="arrow-link mt-12 text-[15px]">
          Your public profile <span aria-hidden="true">→</span>
        </Link>
        {me && profileReady(me) ? (
          <div className="mt-14">
            <h2 className="title mb-3">Tell your people</h2>
            <p className="mb-6 text-[15px] text-mute">
              That you teach here, as a picture in the house&apos;s look, ready to post. A shared link to your profile shows it too.
              The QR code opens your profile from a flyer or a slide at your own events.
            </p>
            <p className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              <a className="link" href={`/instructors/${me.slug}/story.png`} download>Story</a>
              <a className="link" href={`/instructors/${me.slug}/post.png`} download>Post</a>
              <a className="link" href={`/instructors/${me.slug}/qr.svg`} download>QR code</a>
            </p>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
