import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { WeekendPill, placeSteps, placesText } from "@/components/weekends";
import { heldText, waitText } from "@/lib/pay-text";
import { getViewer } from "@/lib/auth";
import { getDb, payMode } from "@/lib/db";
import { canPay, daysBetween, houseTime, nextFreeWeekend, waitlistPosition, weekendSlug } from "@/lib/db/rules";
import { stripeReady } from "@/lib/stripe";
import { PayForm } from "@/components/pay-form";
import { euros, formatDay, formatWeekend, todayIso } from "@/lib/format";
import { getWeekend } from "@/lib/queries";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/env";
import { JsonLd } from "@/components/json-ld";
import { ShareButton } from "@/components/share-button";
import { RegisterForm } from "./register-form";

export async function generateMetadata({ params }: PageProps<"/retreats/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const w = await getWeekend(slug);
  if (!w) return { title: "Retreat" };
  const title = `Weekend ${formatWeekend(w.starts_on, true)}`;
  const description = `Weekend retreat at the Wim Hof Center, Thursday to Sunday, ${formatWeekend(w.starts_on, true)}. ${placesText(w)}. ${euros(w.price_cents, w.currency)} a place; applying is free.`;
  // a shared link reads as this weekend, not as the house in general
  const share = `Thursday to Sunday at Śnieżka, Poland. Only ${w.places} places; applying is free.`;
  return {
    title,
    description,
    openGraph: { siteName: `${site.name} · ${site.foundation}`, type: "website", title: `${title} · ${site.name}`, description: share },
    twitter: { card: "summary_large_image", title: `${title} · ${site.name}`, description: share },
  };
}

export default async function WeekendPage({ params }: PageProps<"/retreats/[slug]">) {
  const { slug } = await params;
  const w = await getWeekend(slug);
  const today = todayIso();
  // a weekend more than 400 days ahead, or one that went by without anyone: no page
  if (!w || daysBetween(today, w.starts_on) > 400 || (w.ends_on < today && !w.retreat_id)) notFound();

  const viewer = await getViewer();
  const db = await getDb();
  const registration =
    viewer && w.retreat_id ? db.registrations.find((g) => g.retreat_id === w.retreat_id && g.user_id === viewer.id && g.status !== "cancelled") ?? null : null;
  const position = registration ? waitlistPosition(db, registration.id) : null;
  const begun = w.starts_on <= today;
  const canSignUp = !begun && !w.soon && (w.state === "open" || w.state === "full" || w.state === "led");
  const full = w.left === 0;
  const waiting = registration ? registration.status !== "confirmed" : false;
  const free = (full && canSignUp && !registration) || (waiting && !begun) ? nextFreeWeekend(db, w.starts_on, today) : null;
  const instead = free ? { href: `/retreats/${weekendSlug(free)}`, label: formatWeekend(free) } : null;
  const settled = registration?.paid_status === "paid" || registration?.paid_status === "waived";

  const facts = [
    { label: "Arrival", value: `Thursday ${formatDay(w.starts_on).replace(/ \d{4}$/, "")}` },
    { label: "Departure", value: `Sunday ${formatDay(w.ends_on).replace(/ \d{4}$/, "")}` },
    { label: "Places", value: placesText(w) },
    { label: "Price", value: w.price_cents ? euros(w.price_cents, w.currency) : "Free" },
  ];

  const url = `${siteUrl()}/retreats/${w.slug}`;
  const event = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `Weekend retreat at the ${site.name}, ${formatWeekend(w.starts_on, true)}`,
    description: `Thursday to Sunday at Śnieżka, Poland. Breath, cold and quiet, for a few days at a time. ${w.places} places; applying is free.`,
    startDate: w.starts_on,
    endDate: w.ends_on,
    eventStatus: w.state === "cancelled" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    maximumAttendeeCapacity: w.places,
    image: [`${url}/opengraph-image`],
    url,
    location: { "@type": "Place", name: `${site.name}, Śnieżka, Karkonosze`, address: { "@type": "PostalAddress", addressCountry: "PL" } },
    organizer: { "@type": "Organization", name: site.name, url: siteUrl() },
    offers: {
      "@type": "Offer",
      url,
      price: (w.price_cents / 100).toFixed(2),
      priceCurrency: w.currency,
      availability: w.left > 0 && canSignUp ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    },
  };

  return (
    <>
      {w.state !== "booked" ? <JsonLd data={event} /> : null}
      <section className="wrap pt-36 md:pt-48">
        <Link href="/retreats" className="eyebrow rise mb-8 inline-block text-mute">← All weekends</Link>
        <p className="eyebrow rise mb-6 text-mute" style={{ ["--rise-delay" as string]: "0.1s" }}>
          Weekend retreat · Thursday to Sunday
        </p>
        <h1 className="display rise" style={{ ["--rise-delay" as string]: "0.15s" }}>
          {formatWeekend(w.starts_on)} <span className="text-mute">{w.ends_on.slice(0, 4)}</span>
        </h1>
        <div className="rise mt-10 flex flex-wrap items-center gap-x-5 gap-y-3" style={{ ["--rise-delay" as string]: "0.3s" }}>
          <WeekendPill weekend={w} />
          {!registration && canSignUp ? (
            // on a phone the form is below the facts: one tap takes you there
            <a href="#join" className="btn btn-ink btn-sm md:hidden">
              {full ? "Join the waitlist" : "Apply free"} <span aria-hidden="true">↓</span>
            </a>
          ) : null}
          {!begun && w.state !== "booked" && w.state !== "cancelled" ? (
            <ShareButton
              url={url}
              title={`Weekend ${formatWeekend(w.starts_on, true)} · ${site.name}`}
              text={`Weekend retreat at the ${site.name}, ${formatWeekend(w.starts_on, true)}: Thursday to Sunday at Śnieżka, Poland.`}
              label={registration ? "Bring someone along" : "Share this weekend"}
            />
          ) : null}
        </div>
      </section>

      <section className="wrap mt-14 md:mt-20">
        <dl className="hairline grid grid-cols-2 md:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="border-b border-line py-6 pr-4 md:border-b-0">
              <dt className="eyebrow mb-3 text-mute">{f.label}</dt>
              <dd className="text-[16px] leading-snug">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap grid gap-20 pb-20 pt-14 md:grid-cols-12 md:gap-12 md:py-28">
        <div className="md:col-span-7">
          <Reveal>
            <h2 className="title mb-8">How to get a place</h2>
            <ol className="hairline">
              {placeSteps(w.price_cents, payMode()).map((step) => (
                <li key={step.n} className="grid grid-cols-12 gap-4 border-b border-line py-6">
                  <span className="col-span-2 font-serif text-[2rem] leading-none text-mute">{step.n}</span>
                  <div className="col-span-10">
                    <p className="text-[17px]">{step.title}</p>
                    <p className="mt-1 text-mute">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          {w.lead ? (
            <Reveal className="mt-20">
              <p className="eyebrow mb-6 text-mute">Your instructor</p>
              <Link href={`/instructors/${w.lead.slug}`} className="group flex items-center gap-5">
                {w.lead.photo ? (
                  <div className="h-20 w-16 shrink-0 overflow-hidden">
                    <Picture src={w.lead.photo} alt={w.lead.display_name} />
                  </div>
                ) : null}
                <p className="title group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{w.lead.display_name}</p>
              </Link>
            </Reveal>
          ) : null}
        </div>

        <aside id="join" className="order-first scroll-mt-24 md:order-none md:col-span-4 md:col-start-9">
          <div className="md:sticky md:top-28">
            {registration ? (
              <div className="notice" role="status">
                <p className="font-serif text-[1.6rem] leading-tight">
                  {registration.status !== "confirmed" ? "You are on the waitlist." : settled ? "Your place is safe." : "Your place is held."}
                </p>
                <p className="mt-3 text-mute">
                  {registration.status !== "confirmed"
                    ? `Number ${position}. ${waitText(payMode())}`
                    : settled
                      ? "See you on Thursday."
                      : registration.hold_until
                        ? `Pay by ${houseTime(registration.hold_until)} (Polish time), or it goes to the next person.`
                        : heldText(payMode())}
                </p>
                {waiting && instead ? (
                  <Link href={instead.href} className="arrow-link mt-4 text-[15px]">
                    Rather a sure place? {instead.label} has places <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
                <div className="mt-6 flex flex-col items-start gap-5">
                  {canPay(db, registration, today) && stripeReady() ? (
                    <PayForm
                      registrationId={registration.id}
                      confirmed={registration.health_confirmed && registration.waiver_accepted}
                      label={`Pay ${euros(w.price_cents, w.currency)}`}
                    />
                  ) : null}
                  <Link href="/me" className="btn btn-line btn-sm">Your weekends</Link>
                  {registration.status === "confirmed" ? (
                    <a className="link text-[15px]" href={`/retreats/${w.slug}/calendar.ics`}>Add to calendar</a>
                  ) : null}
                </div>
              </div>
            ) : canSignUp ? (
              <>
                <h2 className="font-serif text-[clamp(2.6rem,6vw,3.6rem)] leading-[0.95]">{full ? "Join the waitlist" : "Apply free"}</h2>
                <p className="meta mb-10 mt-4 text-mute">
                  {full ? `All places are taken. ${waitText(payMode())}` : "Nothing to pay now."}
                </p>
                {instead ? (
                  <Link href={instead.href} className="arrow-link -mt-6 mb-10 text-[15px]">
                    Rather a sure place? {instead.label} has places <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
                <RegisterForm thursday={w.starts_on} email={viewer?.email ?? null} defaultName={viewer?.fullName ?? ""} full={full} mode={payMode()} instead={instead} />
              </>
            ) : (
              <div className="notice">
                <p className="font-serif text-[1.6rem] leading-tight">
                  {begun
                    ? "This weekend has begun."
                    : w.state === "booked"
                      ? "This weekend is booked."
                      : w.soon
                        ? "This weekend opens soon."
                        : "This weekend does not take place."}
                </p>
                {w.soon && !begun && w.state !== "booked" ? (
                  <p className="mt-3 text-mute">The house opens its weekends a few at a time. The earlier ones are open now.</p>
                ) : null}
                <Link href="/retreats" className="arrow-link mt-4 text-[15px]">
                  Choose another weekend <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}
          </div>
        </aside>
      </section>
    </>
  );
}
