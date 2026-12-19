import { ConfirmButton } from "@/components/confirm-button";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { weekendView } from "@/lib/db/views";
import { formatDateTime, formatDay, formatWeekend, todayIso } from "@/lib/format";
import { houseCalendarUrl } from "@/lib/airbnb";
import { removeAirbnbCalendar } from "../actions";
import { AirbnbForm, CopyLink, ReadNow } from "./forms";

/**
 * The weekend retreats on Airbnb (Paul, 15 Dec 2026: only Thursday to Sunday). Each listing: Airbnb's
 * calendar comes in, the house's goes back out. Bookings show only their days: who it is, Airbnb tells.
 */
export default async function AdminAirbnbPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const db = await getDb();
  const today = todayIso();

  return (
    <div className="grid gap-20">
      <section className="min-w-0">
        <h1 className="headline mb-4">Airbnb</h1>
        <p className="max-w-[62ch] text-mute">
          Places on the weekend retreats, sold on Airbnb as well, Thursday to Sunday only. A booking on Airbnb takes its
          places on that weekend here, like a sign-up. Airbnb in turn sees every night closed except the nights of a weekend
          that has room. The house reads Airbnb every quarter of an hour while people visit the site, whenever Airbnb
          fetches the house&rsquo;s calendar, and once a day in any case.
        </p>
        <ol className="mt-8 grid max-w-[62ch] list-decimal gap-3 ps-5 text-[15px]">
          <li>
            On Airbnb: Calendar, choose the listing, Availability, <em>Connect calendars</em>. Copy the export link and add
            it below with the listing&rsquo;s name.
          </li>
          <li>Copy the house&rsquo;s link that then appears with it, and on Airbnb, in the same place, import it as a calendar.</li>
          <li>
            On Airbnb, in Availability: arrival only on Thursday, three nights at least. The house closes every other night
            anyway.
          </li>
        </ol>
      </section>

      <section aria-labelledby="add-title">
        <h2 id="add-title" className="title mb-6">Add a listing</h2>
        <AirbnbForm />
        <p className="field-hint mt-4">
          Places per booking: how many of the weekend&rsquo;s places one Airbnb booking takes. A bed: 1.
        </p>
      </section>

      <section aria-labelledby="listings-title">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 id="listings-title" className="title">Listings</h2>
          <ReadNow />
        </div>
        <div className="hairline">
          {db.airbnb_calendars.length === 0 ? <p className="py-8 text-mute">No listing yet.</p> : null}
          {db.airbnb_calendars.map((c) => {
            const ahead = db.airbnb_bookings
              .filter((b) => b.calendar_id === c.id && b.ends_on > today)
              .sort((a, b) => a.starts_on.localeCompare(b.starts_on));
            return (
              <article key={c.id} className="grid gap-6 border-b border-line py-8 md:grid-cols-12" data-listing={c.label}>
                <div className="md:col-span-4">
                  <p className="text-[17px]">{c.label}</p>
                  <p className="meta mt-2 text-[12px] text-mute">
                    {c.places} place{c.places === 1 ? "" : "s"} per booking
                  </p>
                  <p className={`mt-3 text-[14px] ${c.error ? "field-error" : "text-mute"}`} data-read={c.error ? "error" : c.synced_at ? "ok" : "none"}>
                    {c.error
                      ? `Could not be read${c.tried_at ? ` (${formatDateTime(c.tried_at)})` : ""}: ${c.error}`
                      : c.synced_at
                        ? `Read ${formatDateTime(c.synced_at)}`
                        : "Not read yet"}
                  </p>
                  <form action={removeAirbnbCalendar} className="mt-5">
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmButton question={`Remove ${c.label}? Its bookings no longer take places here; on Airbnb, remove the house's calendar too.`}>
                      Remove
                    </ConfirmButton>
                  </form>
                </div>
                <div className="grid gap-6 md:col-span-8">
                  <div>
                    <p className="eyebrow mb-3 text-mute">The house&rsquo;s calendar, for Airbnb</p>
                    <CopyLink url={houseCalendarUrl(c)} />
                  </div>
                  <div>
                    <p className="eyebrow mb-3 text-mute">Booked on Airbnb</p>
                    {ahead.length === 0 ? (
                      <p className="text-[15px] text-mute">No booking ahead.</p>
                    ) : (
                      <ul className="grid gap-2 text-[15px]" data-bookings={c.label}>
                        {ahead.map((b) => {
                          const w = weekendView(db, b.starts_on >= today ? thursdayOf(b.starts_on) : thursdayOf(today));
                          return (
                            <li key={b.id}>
                              {formatDay(b.starts_on)} to {formatDay(b.ends_on)}
                              <span className="text-mute">
                                {" "}· weekend {formatWeekend(w.starts_on)}: {w.taken} of {w.places} taken
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/** The Thursday of the weekend a night belongs to (a Sunday to Wednesday night: the next one). */
function thursdayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  // Thursday to Saturday: back to that Thursday; Sunday to Wednesday: on to the next one
  d.setUTCDate(d.getUTCDate() + 4 - d.getUTCDay());
  return d.toISOString().slice(0, 10);
}
