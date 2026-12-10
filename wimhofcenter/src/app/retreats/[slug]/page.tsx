import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { PlacesMeter, WeekendPill, placesText } from "@/components/weekends";
import { contraindications } from "@/content/site";
import { getViewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { daysBetween, waitlistPosition } from "@/lib/db/rules";
import { euros, formatDay, formatWeekend, todayIso } from "@/lib/format";
import { getWeekend } from "@/lib/queries";
import { RegisterForm } from "./register-form";

export async function generateMetadata({ params }: PageProps<"/retreats/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const w = await getWeekend(slug);
  if (!w) return { title: "Retreat" };
  return {
    title: `Weekend ${formatWeekend(w.starts_on, true)}`,
    description: `Weekend retreat at the Wim Hof Center, Thursday to Sunday, ${formatWeekend(w.starts_on, true)}. ${placesText(w)}. Signing up is free.`,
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
  const canSignUp = !begun && (w.state === "open" || w.state === "full" || w.state === "led");
  const full = w.left === 0;

  const facts = [
    { label: "Arrival", value: `Thursday ${formatDay(w.starts_on).replace(/ \d{4}$/, "")}` },
    { label: "Departure", value: `Sunday ${formatDay(w.ends_on).replace(/ \d{4}$/, "")}` },
    { label: "Places", value: placesText(w) },
    { label: "Instructor", value: w.lead ? w.lead.display_name : "Chosen when full" },
    { label: "Price", value: w.lead ? (w.price_cents ? euros(w.price_cents, w.currency) : "Free") : "Set by the instructor" },
  ];

  return (
    <>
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
          <PlacesMeter weekend={w} />
          <span className="meta text-[13px] text-mute">{placesText(w)}</span>
        </div>
      </section>

      <section className="wrap mt-14 md:mt-20">
        <dl className="hairline grid grid-cols-2 md:grid-cols-5">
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
            <h2 className="title mb-8">How this weekend comes about</h2>
            <ol className="hairline">
              {[
                { done: w.taken > 0 || w.filled, text: `Sign up for free. ${w.places} places; after that the waitlist opens.` },
                {
                  done: w.filled || Boolean(w.lead),
                  text: `When all ${w.places} places are taken, every instructor of the house hears of it by e-mail.`,
                },
                {
                  done: Boolean(w.lead),
                  text: w.lead
                    ? `${w.lead.display_name} leads the weekend${w.team.length ? `, with ${w.team.map((t) => t.display_name).join(" and ")}` : ""}.`
                    : "One instructor takes the weekend on and sets the price; two more can join the team.",
                },
                { done: false, text: "You get the price and a link to pay. Then the weekend is yours: arrive on Thursday, leave on Sunday." },
              ].map((step, i) => (
                <li key={i} className="grid grid-cols-12 gap-4 border-b border-line py-5">
                  <span className={`meta col-span-2 ${step.done ? "text-ink" : "text-mute"}`}>
                    {step.done ? "✓" : String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={`col-span-10 ${step.done ? "" : "text-mute"}`}>{step.text}</span>
                </li>
              ))}
            </ol>
          </Reveal>

          {w.lead ? (
            <Reveal className="mt-20">
              <p className="eyebrow mb-6 text-mute">Your instructors</p>
              <ul className="flex flex-col gap-6">
                {[w.lead, ...w.team].map((t, i) => (
                  <li key={t.id}>
                    <Link href={`/instructors/${t.slug}`} className="group flex items-center gap-5">
                      {t.photo ? (
                        <div className="h-20 w-16 shrink-0 overflow-hidden">
                          <Picture src={t.photo} alt={t.display_name} />
                        </div>
                      ) : null}
                      <div>
                        <p className="title group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{t.display_name}</p>
                        <p className="meta mt-1 text-mute">{i === 0 ? "Leads the weekend" : "In the team"}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}
        </div>

        <aside id="join" className="order-first scroll-mt-24 md:order-none md:col-span-4 md:col-start-9">
          <div className="md:sticky md:top-28">
            {registration ? (
              <div className="notice" role="status">
                <p className="font-serif text-[1.6rem] leading-tight">
                  {registration.status === "confirmed" ? "Your place is saved." : "You are on the waitlist."}
                </p>
                <p className="mt-3 text-mute">
                  {registration.status === "confirmed"
                    ? w.lead
                      ? registration.paid_status === "paid" || registration.paid_status === "waived"
                        ? "All set. See you on Thursday."
                        : "The weekend takes place. Pay your place in your account."
                      : `When all ${w.places} places are taken and an instructor takes the weekend on, we write to you to pay.`
                    : `Number ${position} on the waitlist. If a place frees up, it moves to you by itself.`}
                </p>
                <Link href="/me" className="btn btn-ink btn-sm mt-6">Your weekends</Link>
              </div>
            ) : canSignUp ? (
              <>
                <p className="eyebrow mb-3 text-mute">{full ? "Waitlist" : "Sign up · free"}</p>
                <p className="title mb-2">{full ? "All places are taken." : `${w.left} ${w.left === 1 ? "place" : "places"} free.`}</p>
                <p className="meta mb-10 text-mute">
                  {full ? "Join the waitlist: a freed place moves to the first person waiting." : "Nothing to pay now."}
                </p>
                <RegisterForm
                  thursday={w.starts_on}
                  email={viewer?.email ?? null}
                  defaultName={viewer?.fullName ?? ""}
                  defaultPhone={viewer?.phone ?? ""}
                  full={full}
                  places={w.places}
                  contraindications={contraindications}
                  returnTo={`/retreats/${w.slug}#join`}
                />
              </>
            ) : (
              <div className="notice">
                <p className="font-serif text-[1.6rem] leading-tight">
                  {begun ? "This weekend has begun." : w.state === "booked" ? "This weekend is booked." : "This weekend does not take place."}
                </p>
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
