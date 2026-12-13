import Link from "next/link";
import { StatusPill } from "@/components/status-pill";
import { formatDateTime } from "@/lib/format";
import { getDb } from "@/lib/db";
import { houseTime, nextCall, toHouseClock, toInvite } from "@/lib/db/rules";
import { CallForm, InviteForm } from "./call-form";
import { requireAdmin } from "@/lib/auth";

export default async function ApplicationsPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const db = await getDb();
  const now = new Date().toISOString();
  const call = nextCall(db, now);
  const uninvited = toInvite(db, now).length;
  const data = [...db.applications].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const pending = data.filter((a) => a.status === "pending");
  const decided = data.filter((a) => a.status !== "pending");

  const list = (rows: typeof pending) => (
    <div className="hairline">
      {rows.map((a) => (
        <Link key={a.id} href={`/admin/applications/${a.id}`} className="grid grid-cols-12 items-baseline gap-3 border-b border-line py-5 hover:bg-ink/[0.02]">
          <span className="col-span-12 font-serif text-[1.5rem] leading-tight sm:col-span-4">{a.full_name}</span>
          <span className="meta col-span-6 sm:col-span-2">
            {[a.whm_certified ? "WHM" : null, a.whm_retired ? "WHM, retired" : null, a.yoga_teacher ? "Yoga" : null].filter(Boolean).join(" · ")}
            {a.referral_code ? " · invited" : ""}
          </span>
          <span className="col-span-6 text-[15px] text-mute sm:col-span-2">{a.profile_url ? "Profile link" : a.country || "No link"}</span>
          <span className="meta col-span-6 text-mute sm:col-span-2">{formatDateTime(a.created_at).split(",")[0]}</span>
          <span className="col-span-6 text-right sm:col-span-2"><StatusPill status={a.status === "approved" ? "approved" : a.status} label={a.status === "approved" ? "Approved" : undefined} /></span>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-20">
      <section>
        <h1 className="headline mb-8">Applications</h1>
        {pending.length ? list(pending) : <p className="hairline py-8 text-mute">No application is waiting.</p>}
      </section>
      <section aria-labelledby="call-title" className="notice">
        <h2 id="call-title" className="title">Group video call</h2>
        <p className="mt-3 max-w-[60ch] text-[15px] text-mute">
          {call
            ? `Next call: ${houseTime(call.at)} (Polish time). Applicants read the date at once; the invitation gives them the link.`
            : "No call is set. Applicants read that you write to them with the date. Set the next call once, then invite everyone who waits with one click."}
        </p>
        <div className="mt-6">
          <CallForm
            at={db.settings.call_at ? toHouseClock(db.settings.call_at) : ""}
            link={db.settings.call_link ?? ""}
          />
        </div>
        {call ? (
          <div className="mt-6 border-t border-line pt-6">
            <InviteForm count={uninvited} />
          </div>
        ) : null}
      </section>
      {decided.length ? (
        <section>
          <h2 className="eyebrow mb-4 text-mute">Decided</h2>
          {list(decided)}
        </section>
      ) : null}
    </div>
  );
}
