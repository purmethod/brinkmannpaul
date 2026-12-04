import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/form-bits";
import { requireViewer } from "@/lib/auth";
import { formatPrice, formatRange, todayIso } from "@/lib/format";
import { getDb } from "@/lib/db";
import { PasswordForm } from "@/app/account/password-form";
import { cancelRegistration, updateMyDetails } from "./actions";

export const metadata: Metadata = { title: "Your retreats" };

const STATUS: Record<string, { label: string; tone: string }> = {
  confirmed: { label: "Confirmed", tone: "live" },
  waitlisted: { label: "Waitlist", tone: "wait" },
  cancelled: { label: "Cancelled", tone: "off" },
};

export default async function MePage() {
  const viewer = await requireViewer("/me");
  const db = await getDb();
  const rows = db.registrations
    .filter((g) => g.user_id === viewer.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((g) => {
      const r = db.retreats.find((x) => x.id === g.retreat_id);
      const i = r ? db.instructors.find((x) => x.id === r.instructor_id) : undefined;
      return { ...g, retreat: r ? { ...r, instructor: i ? { display_name: i.display_name } : null } : null };
    })
    .filter((g) => g.retreat);
  const today = todayIso();
  const application = db.applications
    .filter((a) => a.user_id === viewer.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];

  return (
    <section className="wrap pb-28 pt-36 md:pt-48">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <div>
          <p className="eyebrow mb-8 text-mute">{viewer.email}</p>
          <h1 className="headline">Your retreats</h1>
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

      <div className="hairline mt-14">
        {rows.length === 0 ? (
          <div className="py-14">
            <p className="text-mute">You have not joined a retreat yet.</p>
            <Link href="/retreats" className="btn btn-ink mt-8">Join a Retreat</Link>
          </div>
        ) : (
          rows.map((r) => {
            const retreat = r.retreat!;
            const s = retreat.status === "cancelled" && r.status !== "cancelled" ? { label: "Retreat cancelled", tone: "off" } : STATUS[r.status];
            const upcoming = retreat.starts_on > today;
            return (
              <article key={r.id} className="grid grid-cols-12 items-baseline gap-4 border-b border-line py-8">
                <p className="meta col-span-12 text-mute md:col-span-3">{formatRange(retreat.starts_on, retreat.ends_on)}</p>
                <div className="col-span-12 md:col-span-5">
                  <Link href={`/retreats/${retreat.slug}`} className="title hover:underline hover:decoration-1 hover:underline-offset-4">
                    {retreat.title}
                  </Link>
                  <p className="mt-1 text-[15px] text-mute">
                    with {retreat.instructor?.display_name} · {formatPrice(retreat.price_cents, retreat.currency)}
                  </p>
                </div>
                <div className="col-span-6 md:col-span-2">
                  <span className="pill" data-tone={s.tone}>{s.label}</span>
                </div>
                <div className="col-span-6 text-right md:col-span-2">
                  {upcoming && r.status !== "cancelled" && retreat.status !== "cancelled" ? (
                    <form action={cancelRegistration}>
                      <input type="hidden" name="registration_id" value={r.id} />
                      <ConfirmButton question={`Cancel your place on ${retreat.title}?`}>Cancel</ConfirmButton>
                    </form>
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
