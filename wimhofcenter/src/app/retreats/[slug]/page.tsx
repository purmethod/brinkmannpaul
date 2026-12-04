import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/picture";
import { Reveal } from "@/components/reveal";
import { contraindications } from "@/content/site";
import { getViewer } from "@/lib/auth";
import { formatPrice, formatRange, plural, seatsLabel, todayIso } from "@/lib/format";
import { getRetreat } from "@/lib/queries";
import { getDb } from "@/lib/db";
import { waitlistPosition } from "@/lib/db/rules";
import { RegisterForm } from "./register-form";

export async function generateMetadata({ params }: PageProps<"/retreats/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const retreat = await getRetreat(slug);
  if (!retreat) return { title: "Retreat" };
  return { title: retreat.title, description: retreat.summary ?? undefined };
}

function programLines(program: string | null) {
  return (program ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^([^:]{1,24}):\s*(.+)$/);
      return m ? { label: m[1], text: m[2] } : { label: "", text: line };
    });
}

export default async function RetreatPage({ params }: PageProps<"/retreats/[slug]">) {
  const { slug } = await params;
  const retreat = await getRetreat(slug);
  if (!retreat) notFound();

  const viewer = await getViewer();
  const isPublic = retreat.status === "approved";
  const open = isPublic && retreat.starts_on > todayIso();
  const full = retreat.seats_taken >= retreat.capacity;

  const db = await getDb();
  const registration = viewer ? db.registrations.find((g) => g.retreat_id === retreat.id && g.user_id === viewer.id) ?? null : null;
  const position = registration ? waitlistPosition(db, registration.id) : null;

  const facts = [
    { label: "Dates", value: formatRange(retreat.starts_on, retreat.ends_on) },
    { label: "Duration", value: plural(retreat.duration_days, "day") },
    { label: "Instructor", value: retreat.instructor?.display_name ?? "" },
    { label: "Places", value: seatsLabel(retreat.capacity, retreat.seats_taken) },
    { label: "Price", value: formatPrice(retreat.price_cents, retreat.currency) },
  ];
  const lines = programLines(retreat.program);

  return (
    <>
      {!isPublic ? (
        <div className="bg-glacier/40 pt-[72px] md:pt-[88px]">
          <p className="wrap eyebrow py-3">Preview · {retreat.status} · not public</p>
        </div>
      ) : null}

      <section className="wrap pt-36 md:pt-48">
        <Link href="/retreats" className="eyebrow rise mb-8 inline-block text-mute">← Retreats</Link>
        <h1 className="display rise max-w-[14ch]" style={{ ["--rise-delay" as string]: "0.15s" }}>{retreat.title}</h1>
        {retreat.summary ? (
          <p className="lede rise mt-10 max-w-[30ch] text-mute md:mt-14" style={{ ["--rise-delay" as string]: "0.3s" }}>
            {retreat.summary}
          </p>
        ) : null}
      </section>

      <section className="wrap mt-16 md:mt-24">
        <dl className="hairline grid grid-cols-2 md:grid-cols-5">
          {facts.map((f) => (
            <div key={f.label} className="border-b border-line py-6 pr-4 md:border-b-0">
              <dt className="eyebrow mb-3 text-mute">{f.label}</dt>
              <dd className="meta text-[15px]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {retreat.cover ? (
        <section className="wrap mt-16 md:mt-24">
          <Reveal className="aspect-[4/5] overflow-hidden md:aspect-[21/9]">
            <Picture src={retreat.cover} alt={retreat.title} />
          </Reveal>
        </section>
      ) : null}

      <section className="wrap grid gap-20 py-24 md:grid-cols-12 md:gap-12 md:py-36">
        <div className="md:col-span-7">
          <Reveal>
            <div className="max-w-[60ch] whitespace-pre-line text-[18px] leading-[1.7]">{retreat.description}</div>
          </Reveal>

          {lines.length ? (
            <Reveal className="mt-20">
              <h2 className="title mb-8">Programme</h2>
              <ol className="hairline">
                {lines.map((l, i) => (
                  <li key={i} className="grid grid-cols-12 gap-4 border-b border-line py-5">
                    <span className="meta col-span-4 text-mute md:col-span-3">{l.label || String(i + 1).padStart(2, "0")}</span>
                    <span className="col-span-8 md:col-span-9">{l.text}</span>
                  </li>
                ))}
              </ol>
            </Reveal>
          ) : null}

          {retreat.instructor ? (
            <Reveal className="mt-20">
              <Link href={`/instructors/${retreat.instructor.slug}`} className="group flex items-center gap-6">
                {retreat.instructorPhoto ? (
                  <div className="h-24 w-20 shrink-0 overflow-hidden">
                    <Picture src={retreat.instructorPhoto} alt={retreat.instructor.display_name} />
                  </div>
                ) : null}
                <div>
                  <p className="eyebrow mb-2 text-mute">Your instructor</p>
                  <p className="title group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                    {retreat.instructor.display_name}
                  </p>
                  <p className="meta mt-1 text-mute">
                    Level {retreat.instructor.cert_level}
                    {retreat.instructor.country ? ` · ${retreat.instructor.country}` : ""}
                  </p>
                </div>
              </Link>
            </Reveal>
          ) : null}
        </div>

        <aside id="join" className="md:col-span-4 md:col-start-9">
          <div className="md:sticky md:top-28">
            <p className="eyebrow mb-3 text-mute">{full ? "Waitlist" : "Book your place"}</p>
            <p className="title mb-2">{formatPrice(retreat.price_cents, retreat.currency)}</p>
            <p className="meta mb-10 text-mute">
              {seatsLabel(retreat.capacity, retreat.seats_taken)}
              {full && retreat.waitlist_count ? ` · ${retreat.waitlist_count} waiting` : ""}
            </p>

            {!open ? (
              <p className="notice">{isPublic ? "Registration for this retreat has closed." : "Registration opens once the house has approved this retreat."}</p>
            ) : registration && registration.status !== "cancelled" ? (
              <div className="notice" role="status">
                <p className="font-serif text-[1.6rem] leading-tight">
                  {registration.status === "confirmed" ? "Your place is held." : "You are on the waitlist."}
                </p>
                <p className="mt-3 text-mute">
                  {registration.status === "confirmed"
                    ? "Your booking is in your account. We will be in touch about payment and what to bring."
                    : `Number ${position} on the waitlist. If a place opens, it moves to you by itself.`}
                </p>
                <Link href="/me" className="link mt-3 inline-block">Your retreats</Link>
              </div>
            ) : (
              <RegisterForm
                retreatId={retreat.id}
                email={viewer?.email ?? null}
                defaultName={viewer?.fullName ?? ""}
                defaultPhone={viewer?.phone ?? ""}
                full={full}
                contraindications={contraindications}
                returnTo={`/retreats/${retreat.slug}#join`}
              />
            )}
          </div>
        </aside>
      </section>
    </>
  );
}
