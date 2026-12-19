import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { WeekendCalendar } from "@/components/weekend-calendar";
import { en } from "@/i18n/messages/en";
import { WeekendPill, freeText } from "@/components/weekends";
import { euros, formatRange, formatWeekend, todayIso } from "@/lib/format";
import { getDb } from "@/lib/db";
import { allWeekends, weekends as weekendList } from "@/lib/db/views";
import { placesFor } from "@/lib/db/rules";
import { mailEveryone } from "@/lib/mailto";
import { cancelRetreat, releaseBlock, releaseLead, reopenRetreat } from "../actions";
import { BedsForm } from "./beds-form";
import { PriceForm } from "./price-form";
import { OpenForm } from "./open-form";
import { NoteForm } from "./note-form";
import { ARRIVAL_DAYS, ARRIVAL_NOTE_MAX } from "@/lib/db/rules";
import { BlockForm } from "./block-form";
import { requireAdmin } from "@/lib/auth";

export default async function AdminWeekendsPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const today = todayIso();
  const db = await getDb();
  const year = weekendList(db, today, 56);
  const withPeople = allWeekends(db).filter((w) => w.ends_on >= today);
  const blocks = db.blocks.filter((b) => b.ends_on >= today).sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1));
  // the weekends one can apply for, to post
  const share = year.filter((w) => !w.soon && (w.state === "open" || w.state === "full" || w.state === "led")).slice(0, 12);
  const free = year.filter((w) => w.state === "open" && w.taken === 0).map((w) => ({ thursday: w.starts_on, label: formatWeekend(w.starts_on, true) }));

  return (
    <div className="grid gap-20">
      <section className="min-w-0">
        <h1 className="headline mb-4">Weekends</h1>
        <p className="mb-12 max-w-[60ch] text-mute">
          Thursday to Sunday, {year[0]?.places ?? placesFor(db.settings.beds)} places each. A weekend is made with its first application. A place is
          held 24 hours for payment, then goes to the next person waiting. When a weekend is full, every instructor gets an
          e-mail, and the first to take it on leads it.
        </p>
        <WeekendCalendar weekends={year} today={today} level={2} words={en.weekends} />
      </section>

      <section>
        <h2 className="title mb-6">With sign-ups</h2>
        <div className="hairline">
          {withPeople.length === 0 ? <p className="py-8 text-mute">No sign-ups ahead yet.</p> : null}
          {withPeople.map((w) => {
            const everyone = mailEveryone(
              db.registrations.filter((g) => g.retreat_id === w.retreat_id && g.status === "confirmed").map((g) => g.email),
              `Your weekend at the Wim Hof Center, ${formatWeekend(w.starts_on, true)}`,
            );
            return (
            <article key={w.slug} className="grid grid-cols-12 items-center gap-x-4 gap-y-3 border-b border-line py-6">
              <div className="col-span-12 md:col-span-3">
                <p className="font-serif text-[1.6rem] leading-none">{formatWeekend(w.starts_on)}</p>
                <p className="meta mt-2 text-mute">{w.starts_on.slice(0, 4)}</p>
              </div>
              <div className="col-span-12 md:col-span-5">
                <div className="flex flex-wrap items-center gap-3">
                  <WeekendPill weekend={w} inner />
                  <span className="meta text-[13px] text-mute">{freeText(w)}</span>
                </div>
                <p className="mt-2 text-[14px] text-mute">
                  {w.lead ? `Led by ${w.lead.display_name}` : w.filled ? "Waiting for an instructor" : "Filling"} · {w.price_cents ? euros(w.price_cents, w.currency) : "free"}
                  {w.team.length ? ` · team: ${w.team.map((t) => t.display_name).join(", ")}` : ""}
                  {w.airbnb ? ` · ${w.airbnb} via Airbnb` : ""}
                </p>
              </div>
              <div className="col-span-12 flex flex-wrap gap-2 md:col-span-4 md:justify-end">
                <Link href={`/admin/registrations?retreat=${w.retreat_id}`} className="btn btn-line btn-sm">Sign-ups</Link>
                {everyone && w.state !== "cancelled" ? <a href={everyone} className="btn btn-line btn-sm">Write to everyone</a> : null}
                {w.lead && w.state !== "cancelled" ? (
                  <form action={releaseLead}>
                    <input type="hidden" name="id" value={w.retreat_id!} />
                    <ConfirmButton question={`Free the lead of ${formatWeekend(w.starts_on)}? Possible only while nobody has paid.`}>Free the lead</ConfirmButton>
                  </form>
                ) : null}
                {w.state === "cancelled" ? (
                  <form action={reopenRetreat}>
                    <input type="hidden" name="id" value={w.retreat_id!} />
                    <ConfirmButton question={`Open ${formatWeekend(w.starts_on)} for sign-up again?`}>Open again</ConfirmButton>
                  </form>
                ) : (
                  <form action={cancelRetreat}>
                    <input type="hidden" name="id" value={w.retreat_id!} />
                    <ConfirmButton question={`Cancel the weekend ${formatWeekend(w.starts_on)}? Every sign-up ends and everyone gets an e-mail.`}>
                      Cancel
                    </ConfirmButton>
                  </form>
                )}
              </div>
            </article>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="title mb-3">For Instagram and print</h2>
        <p className="mb-8 max-w-[60ch] text-mute">
          The house&apos;s two asks and each weekend as a picture in the house&apos;s look, ready to post: a story (9:16) or a
          post (4:5). A shared link to these pages shows the same picture on its own. The QR code opens the page from a
          poster or a flyer; it prints sharp at any size.
        </p>
        <ul className="hairline">
          {[
            { label: "Choose your weekend", path: "/retreats" },
            { label: "Instructors wanted", path: "/apply" },
          ].map((p) => (
            <li key={p.path} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line py-4">
              <span className="min-w-[11rem] font-serif text-[1.3rem] leading-none">{p.label}</span>
              <a className="link text-[15px]" href={`${p.path}/story.png`} download>Story</a>
              <a className="link text-[15px]" href={`${p.path}/post.png`} download>Post</a>
              <a className="link text-[15px]" href={`${p.path}/qr.svg`} download>QR code</a>
              <Link className="link text-[15px] text-mute" href={p.path}>The page</Link>
            </li>
          ))}
          {share.map((w) => (
            <li key={w.slug} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line py-4">
              <span className="min-w-[11rem] font-serif text-[1.3rem] leading-none">{formatWeekend(w.starts_on, true)}</span>
              <a className="link text-[15px]" href={`/retreats/${w.slug}/story.png`} download>Story</a>
              <a className="link text-[15px]" href={`/retreats/${w.slug}/post.png`} download>Post</a>
              <a className="link text-[15px]" href={`/retreats/${w.slug}/qr.svg`} download>QR code</a>
              <Link className="link text-[15px] text-mute" href={`/retreats/${w.slug}`}>The page</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-16 lg:grid-cols-2">
        <div>
          <h2 className="title mb-6">Booked</h2>
          <BlockForm weekends={free} />
          <ul className="hairline mt-10">
            {blocks.length === 0 ? <li className="py-6 text-mute">No weekend is booked.</li> : null}
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 border-b border-line py-4">
                <div>
                  <p className="meta">{formatRange(b.starts_on, b.ends_on)}</p>
                  {b.note ? <p className="text-[15px] text-mute">{b.note}</p> : null}
                </div>
                <form action={releaseBlock}>
                  <input type="hidden" name="id" value={b.id} />
                  <ConfirmButton question="Open these days for sign-up again?">Open</ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="title mb-6">The house sleeps</h2>
          <BedsForm beds={db.settings.beds} />
          <h2 className="title mb-6 mt-14">A place costs</h2>
          <PriceForm cents={db.settings.price_cents} />
          <h2 className="title mb-6 mt-14">Open for applications</h2>
          <OpenForm open={db.settings.open_weekends} />
          <h2 className="title mb-6 mt-14">A week before</h2>
          <NoteForm kind="arrival" note={db.settings.arrival_note ?? ""} days={ARRIVAL_DAYS} max={ARRIVAL_NOTE_MAX} />
          <h2 className="title mb-6 mt-14">The day after</h2>
          <NoteForm kind="after" note={db.settings.after_note ?? ""} days={1} max={ARRIVAL_NOTE_MAX} />
        </div>
      </section>
    </div>
  );
}
