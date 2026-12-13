import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { formatDateTime, formatWeekend, todayIso } from "@/lib/format";
import { getDb } from "@/lib/db";
import { registrationRows, weekends as weekendList } from "@/lib/db/views";
import { adminCancelRegistration, setPaidStatus } from "../actions";
import { PaidSelect } from "./paid-select";
import { AddForm } from "./add-form";
import { requireAdmin } from "@/lib/auth";

export default async function RegistrationsPage({ searchParams }: PageProps<"/admin/registrations">) {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const { retreat: retreatParam } = await searchParams;
  const retreatId = typeof retreatParam === "string" ? retreatParam : "";
  const db = await getDb();
  const retreats = db.retreats
    .filter((r) => r.status === "approved" || r.status === "cancelled")
    .sort((a, b) => (a.starts_on < b.starts_on ? 1 : -1));
  const rows = registrationRows(db, retreatId || null);

  const csv = `/admin/export${retreatId ? `?retreat=${retreatId}` : ""}`;
  // the weekends one can apply for: a full one takes the person onto its waiting list
  const open = weekendList(db, todayIso(), 56)
    .filter((w) => !w.soon && (w.state === "open" || w.state === "full" || w.state === "led"))
    .map((w) => ({ thursday: w.starts_on, label: `${formatWeekend(w.starts_on, true)}${w.state === "full" ? " · full, waiting list" : ""}` }));

  return (
    <div>
      <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h1 className="headline">Sign-ups</h1>
        <a href={csv} className="btn btn-ink btn-sm self-start md:self-auto" download>Export CSV</a>
      </div>

      <section aria-labelledby="add-title" className="notice mb-12">
        <h2 id="add-title" className="title">Add someone</h2>
        <p className="mb-6 mt-3 max-w-[60ch] text-[15px] text-mute">
          For someone who asked by message or on the phone. They get the same e-mails as if they had applied themselves:
          their place or the waiting list, the link to their weekends, and how to pay.
        </p>
        <AddForm weekends={open} />
      </section>

      <form className="mb-10 max-w-xl" action="/admin/registrations">
        <label className="field">
          <span className="field-label">Weekend</span>
          <select className="input" name="retreat" defaultValue={retreatId}>
            <option value="">All weekends</option>
            {retreats.map((r) => (
              <option key={r.id} value={r.id}>{formatWeekend(r.starts_on, true)}{r.status === "cancelled" ? " · cancelled" : ""}</option>
            ))}
          </select>
        </label>
        <button className="link mt-3 text-[14px]" type="submit">Show</button>
      </form>

      {rows.length === 0 ? (
        <p className="hairline py-8 text-mute">No sign-ups{retreatId ? " for this weekend" : ""} yet.</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="table min-w-[920px]">
            <thead>
              <tr><th>Name</th><th>Contact</th><th>Weekend</th><th>Status</th><th>Payment</th><th>Signed up</th><th className="relative"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.full_name}</td>
                  <td className="text-[14px]">
                    <a className="link" href={`mailto:${r.email}`}>{r.email}</a>
                    <br />
                    <span className="text-mute">{r.phone}</span>
                  </td>
                  <td className="text-[14px]">
                    {r.retreat ? (
                      <Link className="link" href={`/admin/registrations?retreat=${r.retreat.id}`}>{formatWeekend(r.retreat.starts_on, true)}</Link>
                    ) : null}
                  </td>
                  <td><StatusPill status={r.status} label={r.waitlist_position ? `Waitlist · ${r.waitlist_position}` : undefined} /></td>
                  <td>
                    <form action={setPaidStatus}>
                      <input type="hidden" name="id" value={r.id} />
                      <PaidSelect value={r.paid_status} />
                    </form>
                  </td>
                  <td className="meta text-mute">{formatDateTime(r.created_at).split(",")[0]}</td>
                  <td className="text-right">
                    {r.status !== "cancelled" ? (
                      <form action={adminCancelRegistration}>
                        <input type="hidden" name="id" value={r.id} />
                        <ConfirmButton question={`Cancel ${r.full_name}'s place? The first person on the waitlist moves up.`}>Cancel</ConfirmButton>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
