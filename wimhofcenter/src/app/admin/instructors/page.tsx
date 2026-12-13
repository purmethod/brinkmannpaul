import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { getDb } from "@/lib/db";
import { teaches } from "@/lib/db/views";
import { setInstructorStatus } from "../actions";
import { requireAdmin } from "@/lib/auth";

export default async function AdminInstructorsPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const db = await getDb();
  const data = [...db.instructors]
    .sort((a, b) => ((a.approved_at ?? "") < (b.approved_at ?? "") ? -1 : 1))
    .map((i) => ({ ...i, referral_codes: db.codes.filter((c) => c.instructor_id === i.id) }));
  return (
    <div>
      <h1 className="headline mb-8">Instructors</h1>
      <div className="hairline">
        {data.map((i) => (
          <div key={i.id} className="grid grid-cols-12 items-center gap-3 border-b border-line py-5">
            <Link href={`/instructors/${i.slug}`} className="col-span-12 font-serif text-[1.5rem] leading-tight hover:underline sm:col-span-4">{i.display_name}</Link>
            <span className="meta col-span-4 sm:col-span-2">{teaches(i) || "—"}</span>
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
