import { fit } from "@/components/fit";
import Link from "next/link";
import { CopyCode } from "./copy-code";
import { siteUrl } from "@/lib/env";
import { JoinForm, LeadForm } from "./lead-form";
import { leaveWeekend } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { PlacesMeter, WeekendPill, freeTextIn } from "@/components/weekends";
import { requireInstructor } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { todayIso } from "@/lib/format";
import { fill } from "@/i18n";
import { weekendIn } from "@/i18n/format";
import type { Locale } from "@/i18n/locales";
import { rich } from "@/i18n/rich";
import { getMessages } from "@/i18n/server";
import { instructorOf, leadsWeekends, userById } from "@/lib/db/rules";
import { mailConfigured } from "@/lib/outbox";
import { hasPassword } from "@/lib/password";
import { instructorWeekends, profileReady } from "@/lib/db/views";
import { mailEveryone } from "@/lib/mailto";

function When({ starts_on, locale, days }: { starts_on: string; locale: Locale; days: string }) {
  return (
    <div>
      <p className="font-serif text-[1.9rem] leading-none">{weekendIn(starts_on, locale)}</p>
      <p className="meta mt-2 text-mute">
        {days} · {starts_on.slice(0, 4)}
      </p>
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ led?: string; joined?: string }> }) {
  const viewer = await requireInstructor();
  const { led, joined } = await searchParams;
  const { locale, t } = await getMessages();
  const d = t.dashboard;
  const days = t.me.days;
  const pill = (status: string) => (status in d.pill ? d.pill[status as keyof typeof d.pill] : undefined);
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
            <p>{d.profileMissing}</p>
            <Link href="/dashboard/profile" className="btn btn-ink btn-sm">
              {d.completeProfile}
            </Link>
          </div>
        ) : null}
        {needsPassword ? (
          <div className="notice" role="status">
            {rich(t.me.device, {
              link: (
                <Link href="/dashboard/profile#password" className="link">
                  {t.me.setPassword}
                </Link>
              ),
            })}
          </div>
        ) : null}
        {lead ? (
          <section aria-labelledby="to-lead" className="room">
            <h1 id="to-lead" className="headline fit" style={fit(d.toLead)}>
              {d.toLead}
            </h1>
            <p className="mt-4 max-w-[52ch] text-[15px] text-mute">{d.toLeadText}</p>
            <div className="hairline mt-8">
              {toLead.length === 0 ? (
                <p className="py-10 text-mute">{d.noneToLead}</p>
              ) : (
                toLead.map((w) => (
                  <article key={w.slug} className="grid gap-6 border-b border-line py-8 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <When starts_on={w.starts_on} locale={locale} days={days} />
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <PlacesMeter weekend={w} />
                        <span className="meta text-[13px] text-mute">
                          {fill(d.participants, { n: w.taken }, locale)}
                          {w.waitlist ? ` · ${fill(d.waiting, { n: w.waitlist }, locale)}` : ""}
                        </span>
                      </div>
                    </div>
                    <div className="md:col-span-7">
                      <LeadForm retreatId={w.retreat_id!} label={weekendIn(w.starts_on, locale, { year: true })} words={{ lead: d.leadThis, taking: d.taking }} />
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        ) : null}
        {lead ? null : (
          <section aria-labelledby="to-join" className="room">
            <h1 id="to-join" className="headline fit" style={fit(d.toJoin)}>
              {d.toJoin}
            </h1>
            <p className="mt-4 max-w-[52ch] text-[15px] text-mute">{d.toJoinText}</p>
            <div className="hairline mt-8">
              {toJoin.length === 0 ? (
                <p className="py-10 text-mute">{d.noneToJoin}</p>
              ) : (
                toJoin.map((w) => (
                  <article key={w.slug} className="grid gap-6 border-b border-line py-8 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <When starts_on={w.starts_on} locale={locale} days={days} />
                      <p className="meta mt-4 text-[13px] text-mute">
                        {fill(d.participants, { n: w.taken }, locale)}
                        {w.lead ? ` · ${fill(d.ledBy, { name: w.lead.display_name })}` : ""}
                      </p>
                    </div>
                    <div className="md:col-span-7">
                      <JoinForm retreatId={w.retreat_id!} label={weekendIn(w.starts_on, locale, { year: true })} words={{ join: d.join, joining: d.joining }} />
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        )}

        <section aria-labelledby="mine">
          <h2 id="mine" className="title scroll-mt-28">
            {d.yours}
          </h2>
          {ledNow ? (
            <div className="notice mt-6" role="status">
              {fill(d.youLead, { date: weekendIn(ledNow.starts_on, locale) })}
            </div>
          ) : null}
          {joinedNow ? (
            <div className="notice mt-6" role="status">
              {fill(d.youJoined, { date: weekendIn(joinedNow.starts_on, locale) })}
            </div>
          ) : null}
          <div className="hairline mt-6">
            {mine.length === 0 ? (
              <p className="py-10 text-mute">{d.noneMine}</p>
            ) : (
              mine.map((w) => (
                <article key={w.slug} className="border-b border-line py-8">
                  <div className="flex flex-wrap items-start justify-between gap-6">
                    <When starts_on={w.starts_on} locale={locale} days={days} />
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="pill" data-tone="ink">
                        {w.role === "lead" ? d.lead : d.team}
                      </span>
                      <WeekendPill weekend={w} inner innerWords={d.inner} />
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] text-mute">
                    {freeTextIn(w, t, locale)}
                    {w.lead && w.role !== "lead" ? ` · ${fill(d.ledBy, { name: w.lead.display_name })}` : ""}
                    {w.team.length ? ` · ${fill(d.teamOf, { names: w.team.map((x) => x.display_name).join(", ") })}` : ""}
                  </p>
                  {w.starts_on >= today ? (
                    <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
                      <a className="link" href={`/retreats/${w.slug}/calendar.ics`}>
                        {t.weekend.addCalendar}
                      </a>
                      {(() => {
                        const everyone = mailEveryone(
                          w.participants.filter((p) => p.status === "confirmed").map((p) => p.email),
                          fill(d.mailSubject, { date: weekendIn(w.starts_on, locale, { year: true }) }),
                        );
                        return everyone ? (
                          <a className="link" href={everyone}>
                            {d.writeAll}
                          </a>
                        ) : null;
                      })()}
                    </p>
                  ) : null}
                  <details className="mt-5">
                    <summary className="cursor-pointer text-[15px] underline decoration-1 underline-offset-4">
                      {fill(d.participants, { n: w.participants.length }, locale)}
                    </summary>
                    <ul className="mt-4">
                      {w.participants.map((p) => (
                        <li key={p.id} className="grid grid-cols-12 gap-2 border-t border-line py-3 text-[14px]">
                          <span className="col-span-12 sm:col-span-4">{p.full_name}</span>
                          <a href={`mailto:${p.email}`} className="link col-span-12 truncate text-mute sm:col-span-4">{p.email}</a>
                          <a href={`tel:${p.phone.replace(/[^+0-9]/g, "")}`} className="col-span-6 text-mute sm:col-span-2">{p.phone}</a>
                          <span className="col-span-6 text-right sm:col-span-2">
                            <StatusPill
                              status={p.status === "waitlisted" ? "waitlisted" : p.paid_status}
                              label={pill(p.status === "waitlisted" ? "waitlisted" : p.paid_status)}
                            />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                  {w.role === "team" && w.starts_on > today ? (
                    <form action={leaveWeekend} className="mt-5">
                      <input type="hidden" name="retreat_id" value={w.retreat_id!} />
                      <ConfirmButton question={fill(d.leaveAsk, { date: weekendIn(w.starts_on, locale) })}>{d.leave}</ConfirmButton>
                    </form>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <aside className="lg:col-span-4">
        <h2 className="title mb-3">{d.invitations}</h2>
        <p className="mb-8 text-[15px] text-mute">{d.invitationsText}</p>
        <ul className="hairline">
          {codes.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-4 border-b border-line py-4">
              <span className={`meta text-[15px] ${c.used_at ? "text-mute line-through" : ""}`}>{c.code}</span>
              {c.used_at ? <span className="pill" data-tone="off">
                  {d.used}
                </span> : <CopyCode text={`${siteUrl()}/apply?code=${c.code}`} />}
            </li>
          ))}
        </ul>
        <Link href={`/instructors/${viewer.instructor?.slug}`} className="arrow-link mt-12 text-[15px]">
          {d.publicProfile}{" "}
          <span aria-hidden="true" className="flip-rtl">
            →
          </span>
        </Link>
        {me && profileReady(me) ? (
          <div className="mt-14">
            <h2 className="title mb-3">{d.tell}</h2>
            <p className="mb-6 text-[15px] text-mute">{d.tellText}</p>
            <p className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              <a className="link" href={`/instructors/${me.slug}/story.png`} download>
                {d.story}
              </a>
              <a className="link" href={`/instructors/${me.slug}/post.png`} download>
                {d.post}
              </a>
              <a className="link" href={`/instructors/${me.slug}/qr.svg`} download>
                {d.qr}
              </a>
            </p>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
