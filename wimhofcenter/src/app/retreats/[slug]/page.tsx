import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { CannotCome, WeekendPill, placeSteps, placesTextIn } from "@/components/weekends";
import { heldText } from "@/lib/pay-text";
import { getViewer } from "@/lib/auth";
import { getDb, payMode } from "@/lib/db";
import { canPay, daysBetween, nextFreeWeekend, weekendSlug } from "@/lib/db/rules";
import { stripeReady } from "@/lib/stripe";
import { PayForm } from "@/components/pay-form";
import { formatWeekend, todayIso } from "@/lib/format";
import { getWeekend } from "@/lib/queries";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/env";
import { JsonLd } from "@/components/json-ld";
import { ShareButton } from "@/components/share-button";
import { RetreatIncluded } from "@/components/retreat-included";
import { RegisterForm } from "./register-form";
import { AccountStep } from "./account-step";
import { hasPassword } from "@/lib/password";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";
import { dayIn, moneyIn, timeIn, weekendIn } from "@/i18n/format";

export async function generateMetadata({ params }: PageProps<"/retreats/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const w = await getWeekend(slug);
  const { locale, t } = await getMessages();
  if (!w) return { title: t.nav.retreats };
  const date = weekendIn(w.starts_on, locale, { year: true });
  const title = fill(t.share.weekend, { date });
  const description = fill(t.share.metaDescription, { date, places: placesTextIn(w, t.weekends, locale), price: moneyIn(w.price_cents, locale, w.currency) });
  // a shared link reads as this weekend, not as the house in general
  const share = fill(t.share.metaShare, { n: String(w.places) });
  return {
    title,
    description,
    openGraph: { siteName: `${site.name} · ${t.foundation}`, type: "website", title: `${title} · ${site.name}`, description: share },
    twitter: { card: "summary_large_image", title: `${title} · ${site.name}`, description: share },
  };
}

export default async function WeekendPage({ params }: PageProps<"/retreats/[slug]">) {
  const { slug } = await params;
  const w = await getWeekend(slug);
  const today = todayIso();
  // a weekend more than 400 days ahead, or one that went by without anyone: no page
  if (!w || daysBetween(today, w.starts_on) > 400 || (w.ends_on < today && !w.retreat_id)) notFound();

  const [viewer, db, { locale, t }] = await Promise.all([getViewer(), getDb(), getMessages()]);
  const tw = t.weekend;
  const registration =
    viewer && w.retreat_id ? db.registrations.find((g) => g.retreat_id === w.retreat_id && g.user_id === viewer.id && g.status !== "cancelled") ?? null : null;
  const begun = w.starts_on <= today;
  const canSignUp = !begun && !w.soon && (w.state === "open" || w.state === "full" || w.state === "led");
  const full = w.left === 0;
  const waiting = registration ? registration.status !== "confirmed" : false;
  const free = (full && canSignUp && !registration) || (waiting && !begun) ? nextFreeWeekend(db, w.starts_on, today) : null;
  const instead = free ? { href: `/retreats/${weekendSlug(free)}`, label: weekendIn(free, locale) } : null;
  const settled = registration?.paid_status === "paid" || registration?.paid_status === "waived";
  // signed up with name and e-mail alone: the next step is a password, and with it the account
  const ownPassword = viewer ? hasPassword(db.users.find((u) => u.id === viewer.id)?.password) : true;

  const facts = [
    { label: tw.arrival, value: fill(tw.thursday, { date: dayIn(w.starts_on, locale) }) },
    { label: tw.departure, value: fill(tw.sunday, { date: dayIn(w.ends_on, locale) }) },
    { label: tw.places, value: placesTextIn(w, t.weekends, locale) },
    { label: tw.price, value: w.price_cents ? moneyIn(w.price_cents, locale, w.currency) : tw.priceFree },
  ];

  const url = `${siteUrl()}/retreats/${w.slug}`;
  const event = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `Weekend retreat at the ${site.name}, ${formatWeekend(w.starts_on, true)}`,
    description: `Three nights in Wim Hof's house at the foot of Śnieżka, Poland: breath, ice-cold water, the mountain. ${w.places} places; applying is free.`,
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
        <Link href="/retreats" className="eyebrow rise tap mb-8 inline-block text-mute">{tw.all}</Link>
        <p className="eyebrow rise mb-6 text-mute" style={{ ["--rise-delay" as string]: "0.1s" }}>
          {tw.eyebrow}
        </p>
        <h1 className="display rise" style={{ ["--rise-delay" as string]: "0.15s" }}>
          {weekendIn(w.starts_on, locale, { long: true })} <span className="text-mute">{w.ends_on.slice(0, 4)}</span>
        </h1>
        <div className="rise mt-10 flex flex-wrap items-center gap-x-5 gap-y-3" style={{ ["--rise-delay" as string]: "0.3s" }}>
          <WeekendPill weekend={w} words={t.weekends} />
          {!registration && canSignUp ? (
            // on a phone the form is below the facts: one tap takes you there
            <a href="#join" className="btn btn-ink btn-sm md:hidden">
              {full ? tw.askPlace : tw.applyFree} <span aria-hidden="true">↓</span>
            </a>
          ) : null}
          {!begun && w.state !== "booked" && w.state !== "cancelled" ? (
            <ShareButton
              url={url}
              title={fill(t.share.title, { date: weekendIn(w.starts_on, locale, { year: true }), site: site.name })}
              text={fill(t.share.text, { date: weekendIn(w.starts_on, locale, { year: true }), site: site.name })}
              label={registration ? tw.bring : tw.share}
            />
          ) : null}
        </div>
      </section>

      <section className="wrap mt-14 md:mt-20">
        <dl className="hairline grid grid-cols-2 md:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="border-b border-line py-6 pe-4 md:border-b-0">
              <dt className="eyebrow mb-3 text-mute">{f.label}</dt>
              <dd className="text-[16px] leading-snug">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap grid gap-20 pb-20 pt-14 md:grid-cols-12 md:gap-12 md:py-28">
        <div className="md:col-span-7">
          <Reveal>
            <RetreatIncluded locale={locale} />
          </Reveal>

          <Reveal className="mt-20">
            <h2 className="title mb-8">{tw.how}</h2>
            <ol className="hairline">
              {placeSteps(w.price_cents, locale).map((step) => (
                <li key={step.n} className="grid grid-cols-12 gap-4 border-b border-line py-6">
                  <span className="col-span-2 text-[2rem] font-bold leading-none text-sea">{step.n}</span>
                  <div className="col-span-10">
                    <p className="text-[17px]">{step.title}</p>
                    <p className="mt-1 text-mute">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <CannotCome locale={locale} className="mt-6" />
          </Reveal>

          {w.lead ? (
            <Reveal className="mt-20">
              <p className="eyebrow mb-6 text-mute">{tw.yourInstructor}</p>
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
                <p className="text-[1.5rem] font-bold leading-tight">
                  {registration.status !== "confirmed" ? tw.onList : settled ? tw.placeSafe : t.form.registered}
                </p>
                <p className="mt-3 text-mute">
                  {registration.status !== "confirmed"
                    ? t.pay.wait
                    : settled
                      ? tw.seeYou
                      : `${tw.placeHeld} ${registration.hold_until ? fill(tw.payBy, { time: timeIn(registration.hold_until, locale) }) : heldText(payMode(), t.pay)}`}
                </p>
                {waiting && instead ? (
                  <Link href={instead.href} className="arrow-link mt-4 text-[15px]">
                    {fill(tw.instead, { label: instead.label })} <span aria-hidden="true" className="flip-rtl">→</span>
                  </Link>
                ) : null}
                {viewer ? <AccountStep email={viewer.email} hasPassword={ownPassword} t={t.form} /> : null}
                <div className="mt-6 flex flex-col items-start gap-5">
                  {canPay(db, registration, today) && stripeReady() ? (
                    <PayForm
                      registrationId={registration.id}
                      confirmed={registration.health_confirmed && registration.waiver_accepted}
                      label={fill(tw.pay, { price: moneyIn(w.price_cents, locale, w.currency) })}
                      words={t.health}
                    />
                  ) : null}
                  <Link href="/me" className="btn btn-line btn-sm">{tw.yourWeekends}</Link>
                  {registration.status === "confirmed" ? (
                    <a className="link text-[15px]" href={`/retreats/${w.slug}/calendar.ics`}>{tw.addCalendar}</a>
                  ) : null}
                </div>
              </div>
            ) : canSignUp ? (
              <>
                <h2 className={`headline text-[clamp(2.2rem,5vw,3.2rem)] leading-[0.95] ${full ? "" : "mb-10"}`}>{full ? tw.askPlace : tw.applyFree}</h2>
                {full ? <p className="meta mb-10 mt-4 text-mute">{`${tw.allTaken} ${t.pay.wait}`}</p> : null}
                {instead ? (
                  <Link href={instead.href} className="arrow-link -mt-6 mb-10 text-[15px]">
                    {fill(tw.instead, { label: instead.label })} <span aria-hidden="true" className="flip-rtl">→</span>
                  </Link>
                ) : null}
                <RegisterForm thursday={w.starts_on} email={viewer?.email ?? null} defaultName={viewer?.fullName ?? ""} full={full} mode={payMode()} instead={instead} t={{ form: t.form, weekend: t.weekend, pay: t.pay }} />
              </>
            ) : (
              <div className="notice">
                <p className="text-[1.5rem] font-bold leading-tight">
                  {begun ? tw.begun : w.state === "booked" ? tw.isBooked : w.soon ? tw.opensSoon : tw.notTaking}
                </p>
                {w.soon && !begun && w.state !== "booked" ? (
                  <p className="mt-3 text-mute">{tw.waves}</p>
                ) : null}
                <Link href="/retreats" className="arrow-link mt-4 text-[15px]">
                  {tw.another} <span aria-hidden="true" className="flip-rtl">→</span>
                </Link>
              </div>
            )}
          </div>
        </aside>
      </section>
    </>
  );
}
