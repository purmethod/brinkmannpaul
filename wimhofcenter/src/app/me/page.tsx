import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/form-bits";
import { PayForm } from "@/components/pay-form";
import { ShareButton } from "@/components/share-button";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/env";
import { requireViewer } from "@/lib/auth";
import { todayIso } from "@/lib/format";
import { getDb, payMode, readDbNow } from "@/lib/db";
import { heldText } from "@/lib/pay-text";
import { getMessages } from "@/i18n/server";
import { moneyIn, timeIn, weekendIn } from "@/i18n/format";
import { rich } from "@/i18n/rich";
import { say } from "@/i18n/say";
import { applicationNext, canPay, nextCall } from "@/lib/db/rules";
import { weekends } from "@/lib/db/views";
import { recordPaid } from "@/lib/payments";
import { getCheckout, stripeReady } from "@/lib/stripe";
import { PasswordForm } from "@/app/account/password-form";
import { hasPassword } from "@/lib/password";
import { mailConfigured } from "@/lib/outbox";
import { cancelRegistration, moveWeekend, updateMyDetails } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.me.title, robots: { index: false } };
}

export default async function MePage({ searchParams }: PageProps<"/me">) {
  const viewer = await requireViewer("/me");
  const { locale, t } = await getMessages();
  const m = t.me;
  const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all);
  const { session_id: sessionId, paid, pay, moved, move } = await searchParams;

  // back from Stripe: the payment is recorded here too, asked from Stripe itself
  let returned: "paid" | "waiting" | null = null;
  // paid at Stripe: shown as paid even when the house's data cannot take it this moment (the webhook brings it later)
  let paidHere: string | null = null;
  if (typeof sessionId === "string") {
    try {
      const session = await getCheckout(sessionId);
      if (session?.metadata?.kind === "weekend") {
        returned = session.payment_status === "paid" ? "paid" : "waiting";
        if (returned === "paid") paidHere = session.metadata?.registration_id ?? session.client_reference_id ?? null;
        await recordPaid(session);
      }
    } catch (error) {
      console.error("[me] payment", error instanceof Error ? error.message : error);
    }
  }

  // a payment recorded just now is not in this request's earlier read
  const db = returned ? await readDbNow() : await getDb();
  const today = todayIso();
  const own = db.users.find((u) => u.id === viewer.id);
  const ownPassword = hasPassword(own?.password);
  const newsletter = Boolean(own?.newsletter_at);
  const rows = db.registrations
    .filter((g) => g.user_id === viewer.id)
    .map((g) => {
      const r = db.retreats.find((x) => x.id === g.retreat_id);
      const lead = r ? db.instructors.find((x) => x.id === r.instructor_id) : undefined;
      return { g, r, lead };
    })
    .filter((x): x is typeof x & { r: NonNullable<typeof x.r> } => Boolean(x.r))
    .sort((a, b) => {
      const ahead = (x: typeof a) => (x.r.ends_on >= today && x.g.status !== "cancelled" ? 0 : 1);
      return ahead(a) - ahead(b) || (a.r.starts_on < b.r.starts_on ? -1 : 1);
    });
  const application = db.applications
    .filter((a) => a.user_id === viewer.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
  const call = nextCall(db, new Date().toISOString());
  const payable = stripeReady();
  const mode = payMode();
  // where a paid place can move: weekends ahead with a free place, where this person is not already
  const mine = new Set(rows.filter((x) => x.g.status !== "cancelled").map((x) => x.r.starts_on));
  const moveTo = weekends(db, today, 52).filter((w) => w.left > 0 && w.state !== "booked" && w.state !== "cancelled" && !mine.has(w.starts_on));

  return (
    <section className="wrap pb-28 pt-36 md:pt-48">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <div>
          <p className="eyebrow mb-8 text-mute">{viewer.email}</p>
          <h1 className="headline">{m.title}</h1>
        </div>
        <div className="flex gap-6 text-[15px]">
          {viewer.role === "admin" ? <Link href="/admin" className="link">{m.admin}</Link> : null}
          {viewer.instructor?.status === "approved" ? <Link href="/dashboard" className="link">{m.dashboard}</Link> : null}
          <form action="/auth/signout" method="post">
            <button className="link" type="submit">{m.signOut}</button>
          </form>
        </div>
      </div>

      {application && viewer.instructor?.status !== "approved" ? (
        <div className="notice mt-14" role="status">
          {application.status === "pending"
            ? call && application.invited_to === call.at
              ? (
                  <>
                    {rich(fill(m.invited, { time: timeIn(call.at, locale) }), {
                      link: (
                        <a className="link break-all" href={call.link} target="_blank" rel="noreferrer">
                          {call.link}
                        </a>
                      ),
                    })}
                    <span className="mt-3 block">
                      <a className="link" href="/me/call.ics">{t.weekend.addCalendar}</a>
                    </span>
                  </>
                )
              : fill(m.applied, { next: applicationNext(db, new Date().toISOString(), t.applyMail) })
            : application.status === "rejected"
              ? m.rejected
              : m.approved}
        </div>
      ) : null}

      {!ownPassword && !mailConfigured() ? (
        <div className="notice mt-6" role="status">
          {rich(m.device, {
            link: (
              <a href="#password" className="link">
                {m.setPassword}
              </a>
            ),
          })}
        </div>
      ) : null}

      {returned === "paid" ? (
        <div className="notice mt-14" role="status">
          {m.paid}
        </div>
      ) : returned === "waiting" || paid === "1" ? (
        <div className="notice mt-14" role="status">{m.waiting}</div>
      ) : pay === "soon" ? (
        <div className="notice mt-14" role="status">{m.paySoon}</div>
      ) : pay === "confirm" ? (
        <div className="notice mt-14" role="alert">{m.payConfirm}</div>
      ) : pay === "error" ? (
        <div className="notice mt-14" role="alert">{m.payError}</div>
      ) : moved === "1" ? (
        <div className="notice mt-14" role="status">{m.moved}</div>
      ) : typeof move === "string" ? (
        <div className="notice mt-14" role="alert">{say(move.slice(0, 200), locale === "en" ? undefined : t.said)}</div>
      ) : null}

      <div className="hairline mt-14">
        {rows.length === 0 ? (
          <div className="py-14">
            <p className="text-mute">{m.none}</p>
            <Link href="/retreats" className="btn btn-ink mt-8">{t.menu.cta}</Link>
          </div>
        ) : (
          rows.map(({ g, r, lead }) => {
            const upcoming = r.starts_on > today;
            const off = g.status === "cancelled" || r.status === "cancelled";
            const settled = g.paid_status === "paid" || g.paid_status === "waived";
            const state = off
              ? { label: r.status === "cancelled" ? m.state.weekendCancelled : m.state.cancelled, tone: "off" }
              : g.status === "waitlisted"
                ? { label: m.state.asked, tone: "wait" }
                : g.paid_status === "paid"
                  ? { label: m.state.paid, tone: "live" }
                  : settled
                    ? { label: m.state.confirmed, tone: "live" }
                    : { label: m.state.toPay, tone: "wait" };
            const next = off
              ? null
              : g.status === "waitlisted"
                ? t.pay.wait
                : !settled
                  ? g.hold_until
                    ? fill(m.heldUntil, { time: timeIn(g.hold_until, locale) })
                    : heldText(mode, t.pay)
                  : `${lead ? `${fill(m.ledBy, { name: lead.display_name })} ` : ""}${m.safe}`;
            const canMove = upcoming && !off && g.status === "confirmed" && settled;
            return (
              <article key={g.id} className={`grid grid-cols-12 items-start gap-x-4 gap-y-4 border-b border-line py-8 ${off ? "opacity-60" : ""}`}>
                <div className="col-span-12 md:col-span-4">
                  <Link href={`/retreats/${r.slug}`} className="font-serif text-[1.9rem] leading-none hover:underline hover:decoration-1 hover:underline-offset-4">
                    {weekendIn(r.starts_on, locale)}
                  </Link>
                  <p className="meta mt-2 text-mute">
                    {m.days} · {r.ends_on.slice(0, 4)}
                  </p>
                </div>
                <div className="col-span-12 md:col-span-5">
                  <span className="pill" data-tone={state.tone}>{state.label}</span>
                  {next ? <p className="mt-3 max-w-[44ch] text-[15px] text-mute">{next}</p> : null}
                  {!off && g.status === "confirmed" && r.ends_on >= today && db.settings.arrival_note ? (
                    <details className="mt-4 max-w-[52ch]">
                      <summary className="cursor-pointer text-[15px] underline decoration-1 underline-offset-4">{m.arrival}</summary>
                      <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{db.settings.arrival_note}</p>
                    </details>
                  ) : null}
                </div>
                <div className="col-span-12 flex flex-wrap items-center gap-x-6 gap-y-3 md:col-span-3 md:justify-end">
                  {canPay(db, g, today) && g.id !== paidHere ? (
                    payable ? (
                      <PayForm
                        registrationId={g.id}
                        confirmed={g.health_confirmed && g.waiver_accepted}
                        label={fill(t.weekend.pay, { price: moneyIn(r.price_cents, locale, r.currency) })}
                        words={t.health}
                      />
                    ) : null
                  ) : null}
                  {upcoming && !off && g.status === "confirmed" ? (
                    <a className="link text-[15px]" href={`/retreats/${r.slug}/calendar.ics`}>
                      {t.weekend.addCalendar}
                    </a>
                  ) : null}
                  {upcoming && !off ? (
                    <ShareButton
                      url={`${siteUrl()}/retreats/${r.slug}`}
                      title={fill(t.share.title, { date: weekendIn(r.starts_on, locale, { year: true }), site: site.name })}
                      text={fill(t.share.text, { date: weekendIn(r.starts_on, locale, { year: true }), site: site.name })}
                      label={t.weekend.bring}
                    />
                  ) : null}
                  {upcoming && !off && !settled ? (
                    <form action={cancelRegistration}>
                      <input type="hidden" name="registration_id" value={g.id} />
                      <ConfirmButton question={fill(g.status === "waitlisted" ? m.cancelAsk : m.cancelPlace, { date: weekendIn(r.starts_on, locale) })}>
                        {m.cancel}
                      </ConfirmButton>
                    </form>
                  ) : null}
                </div>
                {canMove ? (
                  <details className="col-span-12 md:col-span-8 md:col-start-5">
                    <summary className="link cursor-pointer text-[15px]">{m.move}</summary>
                    <p className="mt-3 max-w-[52ch] text-[14px] text-mute">{m.moveText}</p>
                    {moveTo.length ? (
                      <form action={moveWeekend} className="mt-5 flex flex-wrap items-end gap-3">
                        <input type="hidden" name="registration_id" value={g.id} />
                        <label className="field min-w-[220px]">
                          <span className="field-label">{m.newWeekend}</span>
                          <select className="input" name="thursday" required defaultValue="">
                            <option value="" disabled>
                              {m.choose}
                            </option>
                            {moveTo.map((w) => (
                              <option key={w.starts_on} value={w.starts_on}>
                                {weekendIn(w.starts_on, locale, { year: true })}
                              </option>
                            ))}
                          </select>
                        </label>
                        <SubmitButton className="btn btn-ink btn-sm" pendingLabel={m.moving}>
                          {m.moveMine}
                        </SubmitButton>
                      </form>
                    ) : (
                      <p className="mt-4 text-[14px]">
                        {rich(m.noFree, {
                          link: (
                            <Link href="/contact" className="link">
                              {m.writeHouse}
                            </Link>
                          ),
                        })}
                      </p>
                    )}
                  </details>
                ) : null}
              </article>
            );
          })
        )}
      </div>

      <form action={updateMyDetails} className="mt-24 grid max-w-3xl gap-8 md:grid-cols-2">
        <h2 className="title md:col-span-2">{m.details}</h2>
        <label className="field">
          <span className="field-label">{m.fullName}</span>
          <input className="input" name="full_name" autoComplete="name" defaultValue={viewer.fullName ?? ""} />
        </label>
        <label className="field">
          <span className="field-label">{m.phone}</span>
          <input className="input" name="phone" type="tel" autoComplete="tel" defaultValue={viewer.phone ?? ""} />
        </label>
        <label className="check md:col-span-2">
          <input type="checkbox" name="newsletter" defaultChecked={newsletter} />
          <span>{t.login.newsletter}</span>
        </label>
        <div className="md:col-span-2">
          <SubmitButton className="btn btn-line" pendingLabel={m.saving}>
            {m.save}
          </SubmitButton>
        </div>
      </form>

      <div id="password" className="mt-20 max-w-3xl scroll-mt-28">
        <PasswordForm hasPassword={ownPassword} words={t.account} />
      </div>
    </section>
  );
}
