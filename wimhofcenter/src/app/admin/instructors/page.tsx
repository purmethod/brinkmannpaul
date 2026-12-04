import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { createClient } from "@/lib/supabase/server";
import { setInstructorStatus } from "../actions";

export default async function AdminInstructorsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("instructors")
    .select("id, slug, display_name, country, cert_level, status, referral_codes(code, used_at)")
    .order("approved_at");
  return (
    <div>
      <h1 className="headline mb-8">Instructors</h1>
      <div className="hairline">
        {(data ?? []).map((i) => (
          <div key={i.id} className="grid grid-cols-12 items-center gap-3 border-b border-line py-5">
            <Link href={`/instructors/${i.slug}`} className="col-span-12 font-serif text-[1.5rem] leading-tight hover:underline sm:col-span-4">{i.display_name}</Link>
            <span className="meta col-span-4 sm:col-span-2">Level {i.cert_level}</span>
            <span className="col-span-4 text-[15px] text-mute sm:col-span-2">{i.country}</span>
            <span className="meta col-span-4 text-mute sm:col-span-2">{i.referral_codes.filter((c) => c.used_at).length}/{i.referral_codes.length} invited</span>
            <span className="col-span-12 flex items-center justify-end gap-3 sm:col-span-2">
              <StatusPill status={i.status} label={i.status === "approved" ? "Active" : "Revoked"} />
              <form action={setInstructorStatus}>
                <input type="hidden" name="id" value={i.id} />
                <input type="hidden" name="status" value={i.status === "approved" ? "rejected" : "approved"} />
                <ConfirmButton question={i.status === "approved" ? `Revoke ${i.display_name}'s access? Their profile leaves the site.` : `Restore ${i.display_name}?`}>
                  {i.status === "approved" ? "Revoke" : "Restore"}
                </ConfirmButton>
              </form>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
