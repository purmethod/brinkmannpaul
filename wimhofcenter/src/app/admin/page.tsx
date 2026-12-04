import Link from "next/link";
import { StatusPill } from "@/components/status-pill";
import { formatShortRange, todayIso } from "@/lib/format";
import { getDb } from "@/lib/db";
import { upcomingRetreats } from "@/lib/db/views";

export default async function AdminPage() {
  const db = await getDb();
  const today = todayIso();
  const upcoming = upcomingRetreats(db, today, 6);
  const paidPlaques = db.plaques.filter((p) => p.status === "paid").length;
  const newIdeas = db.ideas.filter((i) => i.status === "new").length;

  const tiles = [
    { href: "/admin/applications", label: "Applications waiting", value: db.applications.filter((a) => a.status === "pending").length },
    { href: "/admin/retreats", label: "Retreats in review", value: db.retreats.filter((r) => r.status === "pending").length },
    { href: "/admin/calendar", label: "Date requests", value: db.bookings.filter((b) => b.status === "requested").length },
    { href: "/admin/registrations", label: "Registrations", value: db.registrations.filter((g) => g.status !== "cancelled").length },
    { href: "/admin/build", label: "Plaques to review", value: paidPlaques },
    { href: "/admin/build", label: "New ideas", value: newIdeas },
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
        <h2 className="title mb-6">Coming up</h2>
        <div className="hairline">
          {upcoming.length === 0 ? (
            <p className="py-8 text-mute">No public retreat ahead.</p>
          ) : (
            upcoming.map((r) => (
              <Link key={r.id} href={`/admin/registrations?retreat=${r.id}`} className="grid grid-cols-12 items-baseline gap-3 border-b border-line py-5 hover:bg-ink/[0.02]">
                <span className="meta col-span-12 text-mute sm:col-span-2">{formatShortRange(r.starts_on, r.ends_on)}</span>
                <span className="col-span-12 font-serif text-[1.5rem] leading-tight sm:col-span-5">{r.title}</span>
                <span className="col-span-6 text-[15px] text-mute sm:col-span-2">{r.instructor?.display_name}</span>
                <span className="meta col-span-3 sm:col-span-2">{r.seats_taken}/{r.capacity}{r.waitlist_count ? ` +${r.waitlist_count}` : ""}</span>
                <span className="col-span-3 text-right sm:col-span-1"><StatusPill status={r.status} /></span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
