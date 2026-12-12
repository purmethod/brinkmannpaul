import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/form-bits";
import { PayForm } from "@/components/pay-form";
import { ShareButton } from "@/components/share-button";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/env";
import { requireViewer } from "@/lib/auth";
import { euros, formatWeekend, todayIso } from "@/lib/format";
import { getDb, payMode, readDbNow } from "@/lib/db";
import { heldText, waitText } from "@/lib/pay-text";
import { en } from "@/i18n/messages/en";
import { applicationNext, canPay, houseTime, nextCall, waitlistPosition } from "@/lib/db/rules";
import { weekends } from "@/lib/db/views";
import { recordPaid } from "@/lib/payments";
import { getCheckout, stripeReady } from "@/lib/stripe";
import { PasswordForm } from "@/app/account/password-form";
import { hasPassword } from "@/lib/password";
import { mailConfigured } from "@/lib/outbox";
import { cancelRegistration, moveWeekend, updateMyDetails } from "./actions";

export const metadata: Metadata = { title: "Your weekends", robots: { index: false } };

export default async function MePage({ searchParams }: PageProps<"/me">) {
  const viewer = await requireViewer("/me");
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
  const ownPassword = hasPassword(db.users.find((u) => u.id === viewer.id)?.password);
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
          <h1 className="headline">Your weekends</h1>
        </div>
        <div className="flex gap-6 text-[15px]">
          {viewer.role === "admin" ? <Link href="/admin" className="link">Admin</Link> : null}
          {viewer.instructor?.status === "approved" ? <Link href="/dashboard" className="link">Dashboard</Link> : null}
          <form action="/auth/signout" method="post">
            <button className="link" type="submit">Sign out</button>
          </form>
        </div>
      </div>

      {application && viewer.instructor?.status !== "approved" ? (
        <div className="notice mt-14" role="status">
          {application.status === "pending"
            ? call && application.invited_to === call.at
              ? (
                  <>
                    You are invited to our group video call on {houseTime(call.at)} (Polish time):{" "}
                    <a className="link break-all" href={call.link} target="_blank" rel="noreferrer">{call.link}</a>
                    <span className="mt-3 block">
                      <a className="link" href="/me/call.ics">Add to calendar</a>
                    </span>
                  </>
                )
              : `Your application to teach has arrived. ${applicationNext(db, new Date().toISOString())}`
            : application.status === "rejected"
              ? "The house is not able to invite you to teach at this moment. Thank you for applying."
              : "You teach here now. Your dashboard is open."}
        </div>
      ) : null}

      {!ownPassword && !mailConfigured() ? (
        <div className="notice mt-6" role="status">
          This device knows you. To come back from another phone or computer,{" "}
          <a href="#password" className="link">set a password</a>.
        </div>
      ) : null}

      {returned === "paid" ? (
        <div className="notice mt-14" role="status">
          Thank you. Your place is paid; the receipt comes from Stripe. See you on Thursday.
        </div>
      ) : returned === "waiting" || paid === "1" ? (
        <div className="notice mt-14" role="status">The payment is not through yet. It shows here as soon as Stripe confirms it.</div>
      ) : pay === "soon" ? (
        <div className="notice mt-14" role="status">Online payment opens in the next days. We write to you as soon as it does.</div>
      ) : pay === "confirm" ? (
        <div className="notice mt-14" role="alert">Please confirm the health statement and accept the waiver, then pay.</div>
      ) : pay === "error" ? (
        <div className="notice mt-14" role="alert">The payment page did not open. Please try again in a moment.</div>
      ) : moved === "1" ? (
        <div className="notice mt-14" role="status">Your place has moved. Your payment goes with it.</div>
      ) : typeof move === "string" ? (
        <div className="notice mt-14" role="alert">{move.slice(0, 200)}</div>
      ) : null}

      <div className="hairline mt-14">
        {rows.length === 0 ? (
          <div className="py-14">
            <p className="text-mute">You have not applied for a weekend yet.</p>
            <Link href="/retreats" className="btn btn-ink mt-8">Apply for a Retreat</Link>
          </div>
        ) : (
          rows.map(({ g, r, lead }) => {
            const upcoming = r.starts_on > today;
            const off = g.status === "cancelled" || r.status === "cancelled";
            const position = waitlistPosition(db, g.id);
            const settled = g.paid_status === "paid" || g.paid_status === "waived";
            const state = off
              ? { label: r.status === "cancelled" ? "Weekend cancelled" : "Cancelled", tone: "off" }
              : g.status === "waitlisted"
                ? { label: `Waitlist · ${position}`, tone: "wait" }
                : g.paid_status === "paid"
                  ? { label: "Paid", tone: "live" }
                  : settled
                    ? { label: "Confirmed", tone: "live" }
                    : { label: "To pay", tone: "wait" };
            const next = off
              ? null
              : g.status === "waitlisted"
                ? waitText(mode, en.pay)
                : !settled
                  ? g.hold_until
                    ? `Held for you until ${houseTime(g.hold_until)} (Polish time). Pay by then, or it goes to the next person.`
                    : heldText(mode, en.pay)
                  : `${lead ? `Led by ${lead.display_name}. ` : ""}Your place is safe: arrive on Thursday, leave on Sunday.`;
            const canMove = upcoming && !off && g.status === "confirmed" && settled;
            return (
              <article key={g.id} className={`grid grid-cols-12 items-start gap-x-4 gap-y-4 border-b border-line py-8 ${off ? "opacity-60" : ""}`}>
                <div className="col-span-12 md:col-span-4">
                  <Link href={`/retreats/${r.slug}`} className="font-serif text-[1.9rem] leading-none hover:underline hover:decoration-1 hover:underline-offset-4">
                    {formatWeekend(r.starts_on)}
                  </Link>
                  <p className="meta mt-2 text-mute">Thu – Sun · {r.ends_on.slice(0, 4)}</p>
                </div>
                <div className="col-span-12 md:col-span-5">
                  <span className="pill" data-tone={state.tone}>{state.label}</span>
                  {next ? <p className="mt-3 max-w-[44ch] text-[15px] text-mute">{next}</p> : null}
                  {!off && g.status === "confirmed" && r.ends_on >= today && db.settings.arrival_note ? (
                    <details className="mt-4 max-w-[52ch]">
                      <summary className="cursor-pointer text-[15px] underline decoration-1 underline-offset-4">For your arrival</summary>
                      <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{db.settings.arrival_note}</p>
                    </details>
                  ) : null}
                </div>
                <div className="col-span-12 flex flex-wrap items-center gap-x-6 gap-y-3 md:col-span-3 md:justify-end">
                  {canPay(db, g, today) && g.id !== paidHere ? (
                    payable ? (
                      <PayForm registrationId={g.id} confirmed={g.health_confirmed && g.waiver_accepted} label={`Pay ${euros(r.price_cents, r.currency)}`} />
                    ) : (
                      <span className="text-[14px] text-mute">Online payment opens soon.</span>
                    )
                  ) : null}
                  {upcoming && !off && g.status === "confirmed" ? (
                    <a className="link text-[15px]" href={`/retreats/${r.slug}/calendar.ics`}>Add to calendar</a>
                  ) : null}
                  {upcoming && !off ? (
                    <ShareButton
                      url={`${siteUrl()}/retreats/${r.slug}`}
                      title={`Weekend ${formatWeekend(r.starts_on, true)} · ${site.name}`}
                      text={`Weekend retreat at the ${site.name}, ${formatWeekend(r.starts_on, true)}: Thursday to Sunday at Śnieżka, Poland.`}
                      label="Bring someone along"
                    />
                  ) : null}
                  {upcoming && !off && !settled ? (
                    <form action={cancelRegistration}>
                      <input type="hidden" name="registration_id" value={g.id} />
                      <ConfirmButton question={`Cancel ${g.status === "waitlisted" ? "your waitlist spot" : "your place"} for ${formatWeekend(r.starts_on)}?`}>
                        Cancel
                      </ConfirmButton>
                    </form>
                  ) : null}
                </div>
                {canMove ? (
                  <details className="col-span-12 md:col-span-8 md:col-start-5">
                    <summary className="link cursor-pointer text-[15px]">Cannot come? Move to another weekend</summary>
                    <p className="mt-3 max-w-[52ch] text-[14px] text-mute">
                      Paid places are not refunded. Your payment moves with you to a weekend with a free place.
                    </p>
                    {moveTo.length ? (
                      <form action={moveWeekend} className="mt-5 flex flex-wrap items-end gap-3">
                        <input type="hidden" name="registration_id" value={g.id} />
                        <label className="field min-w-[220px]">
                          <span className="field-label">New weekend</span>
                          <select className="input" name="thursday" required defaultValue="">
                            <option value="" disabled>Choose a weekend</option>
                            {moveTo.map((w) => (
                              <option key={w.starts_on} value={w.starts_on}>
                                {formatWeekend(w.starts_on)} {w.ends_on.slice(0, 4)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Moving…">Move my place</SubmitButton>
                      </form>
                    ) : (
                      <p className="mt-4 text-[14px]">
                        No weekend has a free place right now. <Link href="/contact" className="link">Write to the house</Link>.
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
        <h2 className="title md:col-span-2">Your details</h2>
        <label className="field">
          <span className="field-label">Full name</span>
          <input className="input" name="full_name" autoComplete="name" defaultValue={viewer.fullName ?? ""} />
        </label>
        <label className="field">
          <span className="field-label">Phone</span>
          <input className="input" name="phone" type="tel" autoComplete="tel" defaultValue={viewer.phone ?? ""} />
        </label>
        <div className="md:col-span-2">
          <SubmitButton className="btn btn-line" pendingLabel="Saving…">Save</SubmitButton>
        </div>
      </form>

      <div id="password" className="mt-20 max-w-3xl scroll-mt-28">
        <PasswordForm hasPassword={ownPassword} />
      </div>
    </section>
  );
}
