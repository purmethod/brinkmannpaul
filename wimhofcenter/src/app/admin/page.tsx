import Link from "next/link";
import { WeekendPill, placesText } from "@/components/weekends";
import { formatWeekend, todayIso } from "@/lib/format";
import { getDb } from "@/lib/db";
import { allWeekends } from "@/lib/db/views";

export default async function AdminPage() {
  const db = await getDb();
  const today = todayIso();
  const ahead = allWeekends(db).filter((w) => w.ends_on >= today && w.state !== "cancelled");
  const toLead = ahead.filter((w) => w.state === "full").length;

  const tiles = [
    { href: "/admin/weekends", label: "Full, no instructor yet", value: toLead },
    { href: "/admin/registrations", label: "Sign-ups ahead", value: ahead.reduce((n, w) => n + w.taken + w.waitlist, 0) },
    { href: "/admin/applications", label: "Applications waiting", value: db.applications.filter((a) => a.status === "pending").length },
    { href: "/admin/mail", label: "Mails waiting", value: db.mails.filter((m) => !m.sent_at).length },
    { href: "/admin/build", label: "Plaques to review", value: db.plaques.filter((p) => p.status === "paid").length },
    { href: "/admin/build", label: "New ideas", value: db.ideas.filter((i) => i.status === "new").length },
  ];

  return (
    <div className="grid gap-20">
      <h1 className="sr-only">The house today</h1>
      <section className="grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-3">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="flex min-h-40 flex-col justify-between bg-paper p-5 transition-colors hover:bg-mist md:min-h-52 md:p-7">
            <span className="eyebrow text-mute">{t.label}</span>
            <span className="font-serif text-[4.5rem] leading-none">{t.value}</span>
          </Link>
        ))}
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between gap-6">
          <h2 className="title">Coming up</h2>
          <Link href="/admin/weekends" className="arrow-link text-[15px]">All weekends <span aria-hidden="true">→</span></Link>
        </div>
        <div className="hairline">
          {ahead.length === 0 ? (
            <p className="py-8 text-mute">No sign-ups ahead yet.</p>
          ) : (
            ahead.slice(0, 8).map((w) => (
              <Link
                key={w.slug}
                href={`/admin/registrations?retreat=${w.retreat_id}`}
                className="grid grid-cols-12 items-center gap-3 border-b border-line py-5 hover:bg-ink/[0.02]"
              >
                <span className="col-span-12 font-serif text-[1.5rem] leading-tight sm:col-span-3">{formatWeekend(w.starts_on)}</span>
                <span className="col-span-6 sm:col-span-3"><WeekendPill weekend={w} inner /></span>
                <span className="meta col-span-6 text-[13px] text-mute sm:col-span-3">{placesText(w)}</span>
                <span className="col-span-12 text-[15px] text-mute sm:col-span-3 sm:text-right">{w.lead ? w.lead.display_name : "No instructor yet"}</span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
