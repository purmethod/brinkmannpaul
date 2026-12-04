import Link from "next/link";
import { StatusPill } from "@/components/status-pill";
import { formatShortRange, todayIso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createClient();
  const today = todayIso();
  const [apps, review, upcoming, people, requests] = await Promise.all([
    supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("retreats").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("retreats")
      .select("id, slug, title, starts_on, ends_on, capacity, seats_taken, waitlist_count, status, instructor:instructors(display_name)")
      .eq("status", "approved")
      .gte("ends_on", today)
      .order("starts_on")
      .limit(6),
    supabase.from("registrations").select("id", { count: "exact", head: true }).neq("status", "cancelled"),
    supabase.from("house_bookings").select("id", { count: "exact", head: true }).eq("status", "requested"),
  ]);

  const tiles = [
    { href: "/admin/applications", label: "Applications waiting", value: apps.count ?? 0 },
    { href: "/admin/retreats", label: "Retreats in review", value: review.count ?? 0 },
    { href: "/admin/calendar", label: "Date requests", value: requests.count ?? 0 },
    { href: "/admin/registrations", label: "Registrations", value: people.count ?? 0 },
  ];

  return (
    <div className="grid gap-20">
      <section className="grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className="flex min-h-40 flex-col justify-between bg-paper p-5 transition-colors hover:bg-mist md:min-h-52 md:p-7">
            <span className="eyebrow text-mute">{t.label}</span>
            <span className="font-serif text-[4.5rem] leading-none">{t.value}</span>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="title mb-6">Coming up</h2>
        <div className="hairline">
          {(upcoming.data ?? []).length === 0 ? (
            <p className="py-8 text-mute">No public retreat ahead.</p>
          ) : (
            upcoming.data!.map((r) => (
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
