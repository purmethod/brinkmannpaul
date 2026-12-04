import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { requireInstructor } from "@/lib/auth";
import { calendarWindow, formatRange, todayIso } from "@/lib/format";
import { getBeds } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { CalendarDay } from "@/components/house-calendar";
import { withdrawBooking } from "../actions";
import { InstructorCalendar } from "./instructor-calendar";

export default async function CalendarPage() {
  const viewer = await requireInstructor();
  const supabase = await createClient();
  const today = todayIso();
  const { from, to } = calendarWindow(today);
  const [{ data: days }, { data: bookings }, beds] = await Promise.all([
    supabase.rpc("house_calendar", { p_from: from, p_to: to }),
    supabase
      .from("house_bookings")
      .select("id, starts_on, ends_on, status, retreats(id, title, status)")
      .eq("instructor_id", viewer.id)
      .in("status", ["requested", "confirmed"])
      .gte("ends_on", today)
      .order("starts_on"),
    getBeds(),
  ]);

  return (
    <div>
      <h1 className="headline mb-4">The house</h1>
      <p className="mb-14 max-w-[56ch] text-mute">
        The whole house is yours, by the day: {beds} beds, one group at a time. Tap the first and the last day of your
        stretch, then book the house for those days, or create your retreat on them right away. The house confirms every
        booking.
      </p>

      {(bookings ?? []).length ? (
        <section className="mb-16">
          <h2 className="eyebrow mb-4 text-mute">Your days</h2>
          <ul className="hairline">
            {bookings!.map((b) => {
              const retreat = b.retreats.find((r) => ["draft", "pending", "approved"].includes(r.status));
              return (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
                  <span className="meta">{formatRange(b.starts_on, b.ends_on)}</span>
                  <span className="text-[15px] text-mute">{retreat ? retreat.title : "No retreat yet"}</span>
                  <span className="flex items-center gap-4">
                    <StatusPill status={b.status} />
                    {!retreat ? (
                      <form action={withdrawBooking}>
                        <input type="hidden" name="id" value={b.id} />
                        <ConfirmButton question="Release these days?">Release</ConfirmButton>
                      </form>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <InstructorCalendar days={(days ?? []) as CalendarDay[]} today={today} />
    </div>
  );
}
