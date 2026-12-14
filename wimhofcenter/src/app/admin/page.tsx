import type { ReactNode } from "react";
import Link from "next/link";
import { WeekendPill, freeText } from "@/components/weekends";
import { formatWeekend, todayIso } from "@/lib/format";
import { getDb, holdsRun } from "@/lib/db";
import { mailConfigured } from "@/lib/outbox";
import { stripeReady, webhookSecret } from "@/lib/stripe";
import { ConnectStripe } from "./connect-stripe";
import { siteUrl } from "@/lib/env";
import { NOT_SENT } from "@/lib/db/rules";
import { allWeekends } from "@/lib/db/views";
import { mailDns } from "@/lib/mail-dns";
import { site } from "@/content/site";
import { rescuedWaiting } from "@/lib/rescue";
import { enterRescuedNow } from "./actions";
import { SubmitButton } from "@/components/form-bits";
import { requireAdmin } from "@/lib/auth";

type Missing = { what: string; how: string; action?: ReactNode };

export default async function AdminPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const db = await getDb();
  const today = todayIso();
  const ahead = allWeekends(db).filter((w) => w.ends_on >= today && w.state !== "cancelled");
  const toLead = ahead.filter((w) => w.state === "full").length;
  const ready = mailConfigured();

  const tiles = [
    { href: "/admin/weekends", label: "Full, no instructor yet", value: toLead },
    { href: "/admin/registrations", label: "Sign-ups ahead", value: ahead.reduce((n, w) => n + w.taken + w.waitlist, 0) },
    { href: "/admin/stays", label: "Stays ahead", value: db.stays.filter((x) => x.status === "paid" && x.ends_on > today).length },
    { href: "/admin/applications", label: "Applications waiting", value: db.applications.filter((a) => a.status === "pending").length },
    {
      href: "/admin/mail",
      label: ready ? "Mails waiting" : "Mails to send by hand",
      value: db.mails.filter((m) => !m.sent_at && m.error !== NOT_SENT).length,
    },
    { href: "/admin/build", label: "Plaques to review", value: db.plaques.filter((p) => p.status === "paid").length },
    { href: "/admin/build", label: "New ideas", value: db.ideas.filter((i) => i.status === "new").length },
    { href: "/admin/messages", label: "New messages", value: db.messages.filter((m) => m.status === "new").length },
  ];

  // what the house still needs before people can book: environment variables and DNS records in Vercel
  const dns = await mailDns(site.contactEmail);
  const hook = stripeReady() ? await webhookSecret(0) : null;
  const kept = await rescuedWaiting();
  const failing = ready ? db.mails.filter((m) => !m.sent_at && m.error && m.error !== NOT_SENT) : [];
  const missing = ([
    stripeReady()
      ? null
      : { what: "Payments are off.", how: "Add STRIPE_SECRET_KEY (from the Stripe dashboard, Developers → API keys)." },
    ready
      ? null
      : {
          what: "No e-mail goes out yet; mails wait in the outbox. Until then, Admin → Mail sends each one from your own mail.",
          how: "Add SMTP_URL and MAIL_FROM (Wim Hof Center <hello@wimhofcenter.com>). With iCloud+: SMTP_URL = smtp://you%40icloud.com:APP-PASSWORD@smtp.mail.me.com:587, with an app-specific password from account.apple.com (Sign-In and Security). Any other mailbox: smtps://user:password@host:465.",
        },
    /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY ?? "")
      ? {
          what: "Stripe runs in test mode: payments look real, but no money arrives.",
          how: "Replace STRIPE_SECRET_KEY with the live key (sk_live_…, Stripe → Developers → API keys, test mode off), redeploy, then connect Stripe here again.",
        }
      : null,
    failing.length
      ? {
          what: `${failing.length === 1 ? "An e-mail" : `${failing.length} e-mails`} could not be sent: ${failing[0].error}`,
          how: "Check SMTP_URL and MAIL_FROM in Vercel and redeploy, then Admin → Mail → Try again (or send it from your own mail there). A place held by e-mail keeps its 24 hours until its mail has gone out.",
        }
      : null,
    !stripeReady() || hook
      ? null
      : {
          what: "Stripe does not report payments to the site yet. They are recorded when people come back from paying, or with Check payments.",
          how: `One click sets up the webhook to ${siteUrl()}/api/stripe/webhook at Stripe. Nothing to copy.`,
          action: <ConnectStripe />,
        },
    dns.inbox
      ? null
      : {
          what: `Mail to ${site.contactEmail} does not arrive: ${dns.domain} has no mailbox (no MX record). The site gives this address for questions.`,
          how: `Set up a mailbox or forwarding for ${dns.domain} with a mail provider, and add its MX records in Vercel → Domains → ${dns.domain}.`,
        },
    dns.spf && dns.dmarc
      ? null
      : {
          what: `Mail the house sends from ${dns.domain} may land in spam: ${dns.spf ? "DMARC is" : dns.dmarc ? "SPF is" : "SPF and DMARC are"} missing.`,
          how: `In Vercel → Domains → ${dns.domain}: the SPF TXT record your mail provider gives you, and a TXT record _dmarc with v=DMARC1; p=none.`,
        },
    db.settings.arrival_note
      ? null
      : {
          what: "No note for arrival yet.",
          how: "Weekends → A week before: the address, how to get there, when to arrive, what to bring. It is mailed 7 days before each weekend to everyone with a place.",
        },
  ] as (Missing | null)[]).filter((x): x is Missing => Boolean(x));

  return (
    <div className="grid gap-20">
      <h1 className="sr-only">The house today</h1>
      {kept.length ? (
        <section className="notice" aria-labelledby="kept-title">
          <h2 id="kept-title" className="title">Kept during an outage</h2>
          <p className="mt-3 max-w-[60ch] text-[15px] text-mute">
            {kept.length === 1 ? "One request" : `${kept.length} requests`} came in while the data could not be reached. The
            people read that we have them. The daily run enters them, with their e-mails; or now:
          </p>
          <ul className="mt-4 flex flex-col gap-1 text-[15px]">
            {kept.slice(0, 10).map((k) => (
              <li key={k.name}>
                {k.fields.full_name || k.fields.email},{" "}
                <span className="text-mute">
                  {k.kind === "weekend" ? `weekend of ${formatWeekend(k.fields.thursday)}` : k.kind === "apply" ? "to lead weekends" : "a message"}
                </span>
              </li>
            ))}
          </ul>
          <form action={enterRescuedNow} className="mt-6">
            <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Entering…">Enter them now</SubmitButton>
          </form>
        </section>
      ) : null}
      {missing.length ? (
        <section className="notice" aria-labelledby="setup-title">
          <h2 id="setup-title" className="title">To set up</h2>
          <p className="mt-3 max-w-[60ch] text-[15px] text-mute">
            {holdsRun()
              ? "Each line says where it is set. After a new environment variable, redeploy."
              : "People can apply now; their places are held without a deadline. The 24 hours to pay start once payments and e-mail are set up, with an e-mail to each of them. Environment variables are set in Vercel → Settings → Environment Variables, then redeploy."}
          </p>
          <ul className="mt-6 flex flex-col gap-4">
            {missing.map((m) => (
              <li key={m.what} className="text-[15px]">
                <span className="block">{m.what}</span>
                <span className="block text-mute">{m.how}</span>
                {m.action ?? null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-3">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="flex min-h-40 flex-col justify-between bg-paper p-5 transition-colors hover:bg-mist md:min-h-52 md:p-7">
            <span className="eyebrow text-mute">{t.label}</span>
            <span className="font-serif text-[4.5rem] leading-none">{t.value}</span>
          </Link>
        ))}
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between gap-6">
          <h2 className="title">Coming up</h2>
          <Link href="/admin/weekends" className="arrow-link text-[15px]">All weekends <span aria-hidden="true">→</span></Link>
        </div>
        <div className="hairline">
          {ahead.length === 0 ? (
            <p className="py-8 text-mute">No sign-ups ahead yet.</p>
          ) : (
            ahead.slice(0, 8).map((w) => (
              <Link
                key={w.slug}
                href={`/admin/registrations?retreat=${w.retreat_id}`}
                className="grid grid-cols-12 items-center gap-3 border-b border-line py-5 hover:bg-ink/[0.02]"
              >
                <span className="col-span-12 font-serif text-[1.5rem] leading-tight sm:col-span-3">{formatWeekend(w.starts_on)}</span>
                <span className="col-span-6 sm:col-span-3"><WeekendPill weekend={w} inner /></span>
                <span className="meta col-span-6 text-[13px] text-mute sm:col-span-3">{freeText(w)}</span>
                <span className="col-span-12 text-[15px] text-mute sm:col-span-3 sm:text-right">{w.lead ? w.lead.display_name : "No instructor yet"}</span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
