import "server-only";
import { after } from "next/server";
import { hasStore, transact } from "./db";
import { claimMails, mailFailed, mailSent } from "./db/rules";
import { siteUrl } from "./env";
import { deliver, smtpConfig } from "./smtp";

const BATCH = 20;

/** Is a mailbox set up (SMTP_URL)? Without one the mails wait in the outbox, visible to the admin. */
export function mailConfigured(): boolean {
  try {
    return smtpConfig() !== null;
  } catch {
    return false;
  }
}

/** Sends what is due in the outbox now. */
export async function sendOutbox(): Promise<{ sent: number; failed: number; error: string | null }> {
  let config;
  try {
    config = smtpConfig();
  } catch (error) {
    return { sent: 0, failed: 0, error: (error as Error).message };
  }
  if (!config || !hasStore()) return { sent: 0, failed: 0, error: config ? null : "No mailbox is set up (SMTP_URL)." };
  const site = siteUrl();
  let sent = 0;
  const errors: string[] = [];
  // a full weekend writes to every participant at once: send in rounds of BATCH until the outbox is empty
  for (let round = 0; round < 10; round++) {
    const due = await transact((db, now) => claimMails(db, now, BATCH));
    if (!due.length) break;
    const results = await deliver(
      config,
      due.map((m) => ({ id: m.id, to: m.to_email, subject: m.subject, body: m.body.replaceAll("{site}", site) })),
    );
    await transact((db, now) => {
      for (const r of results) {
        if (r.ok) mailSent(db, r.id, now);
        else mailFailed(db, r.id, r.error ?? "failed");
      }
    });
    for (const r of results) {
      if (r.ok) sent++;
      else errors.push(r.error ?? "failed");
    }
    if (due.length < BATCH) break;
  }
  if (errors.length) console.error("[mail]", errors.join(" | "));
  return { sent, failed: errors.length, error: errors[0] ?? null };
}

/** After the response: whatever a change wrote to the outbox goes out. */
export function sendOutboxSoon() {
  // not while the site is built: only a running site sends
  if (!mailConfigured() || process.env.NEXT_PHASE === "phase-production-build") return;
  const run = () => sendOutbox().then(() => undefined, (e) => console.error("[mail]", e));
  try {
    after(run);
  } catch {
    void run();
  }
}
