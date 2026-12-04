import { ConfirmButton } from "@/components/confirm-button";
import type { CalendarDay } from "@/components/house-calendar";
import { addDays, calendarWindow, formatRange, todayIso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { decideBooking, releaseBlock } from "../actions";
import { AdminCalendar } from "./admin-calendar";
import { BedsForm } from "./beds-form";

export default async function AdminCalendarPage() {
  const supabase = await createClient();
  const today = todayIso();
  const { from, to } = calendarWindow(today);
  const [{ data: days }, { data: blocks }, { data: bookings }, { data: settings }] = await Promise.all([
    supabase.rpc("house_calendar", { p_from: from, p_to: to }),
    supabase.from("house_blocks").select("id, starts_on, ends_on, note").gte("ends_on", today).order("starts_on"),
    supabase
      .from("house_bookings")
      .select("id, starts_on, ends_on, status, note, instructor:instructors(display_name), retreats(title, status)")
      .in("status", ["requested", "confirmed"])
      .gte("ends_on", today)
      .order("starts_on"),
    supabase.from("house_settings").select("beds").maybeSingle(),
  ]);

  // the admin sees who is in the house
  const labels = new Map<string, string>();
  for (const b of bookings ?? []) {
    const retreat = b.retreats.find((r) => ["draft", "pending", "approved"].includes(r.status));
    const label = `${b.instructor?.display_name ?? ""}${retreat ? ` · ${retreat.title}` : " · held"}`;
    for (let d = b.starts_on; d <= b.ends_on; d = addDays(d, 1)) labels.set(d, label);
  }
  for (const b of blocks ?? []) {
    for (let d = b.starts_on; d <= b.ends_on; d = addDays(d, 1)) labels.set(d, `Closed${b.note ? ` · ${b.note}` : ""}`);
  }
  const withLabels: CalendarDay[] = ((days ?? []) as CalendarDay[]).map((d) => ({ ...d, mine: false, label: labels.get(d.day) ?? null }));

  return (
    <div className="grid gap-20">
      <section>
        <h1 className="headline mb-4">The house</h1>
        <p className="mb-14 max-w-[56ch] text-mute">Tap a first and a last day to close the house. Requests and retreats appear here as instructors book.</p>
        <AdminCalendar days={withLabels} today={today} />
      </section>

      <section>
        <h2 className="eyebrow mb-6 text-mute">The house sleeps</h2>
        <BedsForm beds={settings?.beds ?? 20} />
      </section>

      <section className="grid gap-16 lg:grid-cols-2">
        <div>
          <h2 className="title mb-6">Bookings</h2>
          <ul className="hairline">
            {(bookings ?? []).length === 0 ? <li className="py-6 text-mute">None ahead.</li> : null}
            {(bookings ?? []).map((b) => {
              const retreat = b.retreats.find((r) => ["draft", "pending", "approved"].includes(r.status));
              return (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4">
                  <div>
                    <p className="meta">{formatRange(b.starts_on, b.ends_on)}</p>
                    <p className="text-[15px] text-mute">
                      {b.instructor?.display_name} · {retreat ? retreat.title : "dates held, no retreat yet"} · {b.status}
                    </p>
                  </div>
                  {!retreat ? (
                    <div className="flex gap-2">
                      {b.status === "requested" ? (
                        <form action={decideBooking}>
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="decision" value="confirm" />
                          <button className="btn btn-line btn-sm" type="submit">Confirm</button>
                        </form>
                      ) : null}
                      <form action={decideBooking}>
                        <input type="hidden" name="id" value={b.id} />
                        <input type="hidden" name="decision" value="decline" />
                        <ConfirmButton question="Release these days?">Release</ConfirmButton>
                      </form>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h2 className="title mb-6">Closed</h2>
          <ul className="hairline">
            {(blocks ?? []).length === 0 ? <li className="py-6 text-mute">The house is open on every day.</li> : null}
            {(blocks ?? []).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 border-b border-line py-4">
                <div>
                  <p className="meta">{formatRange(b.starts_on, b.ends_on)}</p>
                  {b.note ? <p className="text-[15px] text-mute">{b.note}</p> : null}
                </div>
                <form action={releaseBlock}>
                  <input type="hidden" name="id" value={b.id} />
                  <ConfirmButton question="Open these days again?">Open</ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
