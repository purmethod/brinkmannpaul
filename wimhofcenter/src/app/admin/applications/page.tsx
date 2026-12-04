import Link from "next/link";
import { StatusPill } from "@/components/status-pill";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function ApplicationsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("id, full_name, email, country, cert_level, years_experience, sessions_led, referral_code, status, created_at")
    .order("created_at", { ascending: false });
  const pending = (data ?? []).filter((a) => a.status === "pending");
  const decided = (data ?? []).filter((a) => a.status !== "pending");

  const list = (rows: typeof pending) => (
    <div className="hairline">
      {rows.map((a) => (
        <Link key={a.id} href={`/admin/applications/${a.id}`} className="grid grid-cols-12 items-baseline gap-3 border-b border-line py-5 hover:bg-ink/[0.02]">
          <span className="col-span-12 font-serif text-[1.5rem] leading-tight sm:col-span-4">{a.full_name}</span>
          <span className="meta col-span-6 sm:col-span-2">Level {a.cert_level}{a.referral_code ? " · invited" : ""}</span>
          <span className="col-span-6 text-[15px] text-mute sm:col-span-2">{a.country}</span>
          <span className="meta col-span-6 text-mute sm:col-span-2">{formatDateTime(a.created_at).split(",")[0]}</span>
          <span className="col-span-6 text-right sm:col-span-2"><StatusPill status={a.status === "approved" ? "approved" : a.status} label={a.status === "approved" ? "Approved" : undefined} /></span>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="grid gap-20">
      <section>
        <h1 className="headline mb-8">Applications</h1>
        {pending.length ? list(pending) : <p className="hairline py-8 text-mute">No application is waiting.</p>}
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
