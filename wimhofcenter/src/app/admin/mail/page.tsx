import { SubmitButton } from "@/components/form-bits";
import { formatDateTime } from "@/lib/format";
import { getDb } from "@/lib/db";
import { mailByHand, MAX_TRIES, NOT_SENT } from "@/lib/db/rules";
import { siteUrl } from "@/lib/env";
import { mailtoOf } from "@/lib/mailto";
import { mailConfigured } from "@/lib/outbox";
import { markSentByHand, retryMail } from "../actions";
import { SendForm, TestForm } from "./send-form";
import { requireAdmin } from "@/lib/auth";

export default async function AdminMailPage() {
  await requireAdmin(); // every admin page checks for itself, not only the layout
  const db = await getDb();
  const mails = [...db.mails].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 200);
  const waiting = db.mails.filter((m) => !m.sent_at).length;
  const ready = mailConfigured();
  const site = siteUrl();
  const now = new Date().toISOString();

  return (
    <div className="grid gap-14">
      <section className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-7">
          <h1 className="headline mb-4">Mail</h1>
          <p className="max-w-[60ch] text-mute">
            Every e-mail the house sends: to participants when they sign up, move up or can pay; to every instructor when a
            weekend is full. They go out by themselves, from the house&apos;s own mailbox.
          </p>
        </div>
        <div className="md:col-span-4 md:col-start-9 md:self-end">
          {ready ? (
            <div className="flex flex-col gap-6">
              <SendForm />
              <TestForm />
            </div>
          ) : (
            <p className="notice text-[15px]">
              No mailbox is set up yet, so the mails wait here. In Vercel, add <span className="meta">SMTP_URL</span> (for example
              smtps://hello%40wimhofcenter.com:password@smtp.your-host.com:465) and <span className="meta">MAIL_FROM</span>{" "}
              (Wim Hof Center &lt;hello@wimhofcenter.com&gt;), then deploy again. Until then, open a waiting mail and send it
              from your own mail: one click writes it, with fresh links.
            </p>
          )}
          <p className="meta mt-4 text-mute">{waiting} waiting</p>
        </div>
      </section>

      <section className="hairline">
        {mails.length === 0 ? <p className="py-8 text-mute">No mail yet.</p> : null}
        {mails.map((m) => {
          const hand = !m.sent_at && (!ready || m.tries >= MAX_TRIES) ? mailByHand(db, m.id, now) : null;
          const state = m.sent_at
            ? { label: "Sent", tone: "live" }
            : m.error === NOT_SENT
              ? { label: "Not sent", tone: "off" }
              : m.tries >= MAX_TRIES
                ? { label: "Failed", tone: "off" }
              : m.error
                ? { label: "Trying again", tone: "wait" }
                : { label: "Waiting", tone: "wait" };
          return (
            <details key={m.id} className="border-b border-line py-4">
              <summary className="grid cursor-pointer grid-cols-12 items-baseline gap-3 [&::-webkit-details-marker]:hidden">
                <span className="col-span-12 truncate text-[15px] sm:col-span-5">{m.subject}</span>
                <span className="col-span-7 truncate text-[14px] text-mute sm:col-span-3">{m.to_email}</span>
                <span className="meta col-span-5 text-right text-[12px] text-mute sm:col-span-2">{formatDateTime(m.sent_at ?? m.created_at).replace(" UTC", "")}</span>
                <span className="col-span-12 sm:col-span-2 sm:text-right">
                  <span className="pill" data-tone={state.tone}>{state.label}</span>
                </span>
              </summary>
              <pre className="mt-4 whitespace-pre-wrap rounded-[2px] bg-mist/60 p-4 font-sans text-[14px] leading-relaxed">{m.body}</pre>
              {m.error ? <p className="field-error mt-3">{m.error}</p> : null}
              {hand ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <a className="btn btn-ink btn-sm" href={mailtoOf(hand, site)}>Send from your mail ↗</a>
                  <form action={markSentByHand}>
                    <input type="hidden" name="id" value={m.id} />
                    <SubmitButton className="btn btn-line btn-sm" pendingLabel="…">Mark as sent</SubmitButton>
                  </form>
                </div>
              ) : null}
              {!m.sent_at && m.error && m.error !== NOT_SENT ? (
                <form action={retryMail} className="mt-3">
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton className="btn btn-line btn-sm" pendingLabel="…">Try again now</SubmitButton>
                </form>
              ) : null}
            </details>
          );
        })}
      </section>
    </div>
  );
}
