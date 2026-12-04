import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { formatDateTime, formatShortRange } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { adminCancelRegistration, setPaidStatus } from "../actions";
import { PaidSelect } from "./paid-select";

export default async function RegistrationsPage({ searchParams }: PageProps<"/admin/registrations">) {
  const { retreat: retreatParam } = await searchParams;
  const retreatId = typeof retreatParam === "string" ? retreatParam : "";
  const supabase = await createClient();

  const { data: retreats } = await supabase
    .from("retreats")
    .select("id, title, starts_on, ends_on")
    .in("status", ["approved", "cancelled"])
    .order("starts_on", { ascending: false });

  let query = supabase
    .from("registrations")
    .select("id, full_name, email, phone, status, paid_status, created_at, retreat:retreats(id, title, starts_on, ends_on)")
    .order("created_at", { ascending: false });
  if (retreatId) query = query.eq("retreat_id", retreatId);
  const { data: rows } = await query;

  const csv = `/admin/export${retreatId ? `?retreat=${retreatId}` : ""}`;

  return (
    <div>
      <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h1 className="headline">Registrations</h1>
        <a href={csv} className="btn btn-ink btn-sm self-start md:self-auto" download>Export CSV</a>
      </div>

      <form className="mb-10 max-w-xl" action="/admin/registrations">
        <label className="field">
          <span className="field-label">Retreat</span>
          <select className="input" name="retreat" defaultValue={retreatId}>
            <option value="">All retreats</option>
            {(retreats ?? []).map((r) => (
              <option key={r.id} value={r.id}>{formatShortRange(r.starts_on, r.ends_on)} {r.starts_on.slice(0, 4)} · {r.title}</option>
            ))}
          </select>
        </label>
        <button className="link mt-3 text-[14px]" type="submit">Show</button>
      </form>

      {(rows ?? []).length === 0 ? (
        <p className="hairline py-8 text-mute">No registrations{retreatId ? " for this retreat" : ""} yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="table min-w-[920px]">
            <thead>
              <tr><th>Name</th><th>Contact</th><th>Retreat</th><th>Status</th><th>Payment</th><th>Joined</th><th></th></tr>
            </thead>
            <tbody>
              {rows!.map((r) => (
                <tr key={r.id}>
                  <td>{r.full_name}</td>
                  <td className="text-[14px]">
                    <a className="link" href={`mailto:${r.email}`}>{r.email}</a>
                    <br />
                    <span className="text-mute">{r.phone}</span>
                  </td>
                  <td className="text-[14px]">
                    {r.retreat ? (
                      <Link className="link" href={`/admin/registrations?retreat=${r.retreat.id}`}>{r.retreat.title}</Link>
                    ) : null}
                  </td>
                  <td><StatusPill status={r.status} /></td>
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
