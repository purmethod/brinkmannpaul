import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/form-bits";
import { requireViewer } from "@/lib/auth";
import { euros, formatWeekend, todayIso } from "@/lib/format";
import { getDb, readDbNow } from "@/lib/db";
import { canPay, waitlistPosition } from "@/lib/db/rules";
import { recordPaid } from "@/lib/payments";
import { getCheckout, stripeReady } from "@/lib/stripe";
import { PasswordForm } from "@/app/account/password-form";
import { site } from "@/content/site";
import { cancelRegistration, payForWeekend, updateMyDetails } from "./actions";

export const metadata: Metadata = { title: "Your weekends", robots: { index: false } };

export default async function MePage({ searchParams }: PageProps<"/me">) {
  const viewer = await requireViewer("/me");
  const { session_id: sessionId, paid, pay } = await searchParams;

  // back from Stripe: the payment is recorded here too, asked from Stripe itself
  let returned: "paid" | "waiting" | null = null;
  if (typeof sessionId === "string") {
    try {
      const session = await getCheckout(sessionId);
      if (session?.metadata?.kind === "weekend") {
        await recordPaid(session);
        returned = session.payment_status === "paid" ? "paid" : "waiting";
      }
    } catch (error) {
      console.error("[me] payment", error instanceof Error ? error.message : error);
    }
  }

  // a payment recorded just now is not in this request's earlier read
  const db = returned ? await readDbNow() : await getDb();
  const today = todayIso();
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
  const payable = stripeReady();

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
            ? "Your application to teach has arrived. The house reads every one itself; you see the answer here."
            : application.status === "rejected"
              ? "The house is not able to invite you to teach at this moment. Thank you for applying."
              : "You teach here now. Your dashboard is open."}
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
      ) : pay === "error" ? (
        <div className="notice mt-14" role="alert">The payment page did not open. Please try again in a moment.</div>
      ) : null}

      <div className="hairline mt-14">
        {rows.length === 0 ? (
          <div className="py-14">
            <p className="text-mute">You have not signed up for a weekend yet.</p>
            <Link href="/retreats" className="btn btn-ink mt-8">Join a Retreat</Link>
          </div>
        ) : (
          rows.map(({ g, r, lead }) => {
            const upcoming = r.starts_on > today;
            const off = g.status === "cancelled" || r.status === "cancelled";
            const position = waitlistPosition(db, g.id);
            const state = off
              ? { label: r.status === "cancelled" ? "Weekend cancelled" : "Cancelled", tone: "off" }
              : g.status === "waitlisted"
                ? { label: `Waitlist · ${position}`, tone: "wait" }
                : g.paid_status === "paid"
                  ? { label: "Paid", tone: "live" }
                  : lead && (g.paid_status === "waived" || r.price_cents === 0)
                    ? { label: "Confirmed", tone: "live" }
                    : lead
                      ? { label: "To pay", tone: "wait" }
                      : { label: "Place saved", tone: "live" };
            const next = off
              ? null
              : g.status === "waitlisted"
                ? "If a place frees up, it moves to you by itself, and we write to you."
                : !lead
                  ? `Signing up is free. When all ${r.capacity} places are taken and an instructor takes the weekend on, you pay here.`
                  : g.paid_status === "paid"
                    ? `Led by ${lead.display_name}. All set: arrive on Thursday, leave on Sunday.`
                    : r.price_cents === 0
                      ? `Led by ${lead.display_name}. Nothing to pay.`
                      : `Led by ${lead.display_name}. Your place: ${euros(r.price_cents, r.currency)}.`;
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
                </div>
                <div className="col-span-12 flex flex-wrap items-center gap-x-6 gap-y-3 md:col-span-3 md:justify-end">
                  {canPay(db, g, today) ? (
                    payable ? (
                      <form action={payForWeekend}>
                        <input type="hidden" name="registration_id" value={g.id} />
                        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Opening…">
                          Pay {euros(r.price_cents, r.currency)}
                        </SubmitButton>
                      </form>
                    ) : (
                      <span className="text-[14px] text-mute">Online payment opens soon.</span>
                    )
                  ) : null}
                  {upcoming && !off && g.paid_status !== "paid" ? (
                    <form action={cancelRegistration}>
                      <input type="hidden" name="registration_id" value={g.id} />
                      <ConfirmButton question={`Cancel your place for ${formatWeekend(r.starts_on)}?`}>Cancel</ConfirmButton>
                    </form>
                  ) : upcoming && !off ? (
                    <a href={`mailto:${site.contactEmail}`} className="link text-[14px]">Cancel by e-mail</a>
                  ) : null}
                </div>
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

      <div className="mt-20 max-w-3xl">
        <PasswordForm />
      </div>
    </section>
  );
}
