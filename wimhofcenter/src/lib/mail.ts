import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type Mail = {
  to: string | string[];
  subject: string;
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
  footnote?: string;
};

const FROM = () => process.env.EMAIL_FROM ?? "Wim Hof Center <hello@wimhofcenter.com>";

function escape(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Quiet, one-column mail in the house style. */
export function renderMail(mail: Mail): { html: string; text: string } {
  const paragraphs = mail.paragraphs
    .map((p) => `<p style="margin:0 0 18px;font:16px/1.6 -apple-system,Helvetica,Arial,sans-serif;color:#0A0A0A">${escape(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const cta = mail.cta
    ? `<p style="margin:32px 0"><a href="${escape(mail.cta.url)}" style="display:inline-block;background:#0A0A0A;color:#F4F4F1;text-decoration:none;font:15px/1 -apple-system,Helvetica,Arial,sans-serif;padding:16px 28px;border-radius:999px">${escape(mail.cta.label)}</a></p>
       <p style="margin:0 0 18px;font:12px/1.6 -apple-system,Helvetica,Arial,sans-serif;color:#5C5C58;word-break:break-all">${escape(mail.cta.url)}</p>`
    : "";
  const footnote = mail.footnote
    ? `<p style="margin:24px 0 0;font:13px/1.6 -apple-system,Helvetica,Arial,sans-serif;color:#5C5C58">${escape(mail.footnote)}</p>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#F4F4F1">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F4F1"><tr><td align="center" style="padding:48px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding-bottom:40px;font:11px/1 ui-monospace,Menlo,monospace;letter-spacing:.16em;text-transform:uppercase;color:#5C5C58">Wim Hof Center</td></tr>
<tr><td><h1 style="margin:0 0 28px;font:400 34px/1.1 Georgia,'Times New Roman',serif;color:#0A0A0A">${escape(mail.heading)}</h1>${paragraphs}${cta}${footnote}</td></tr>
<tr><td style="padding-top:48px;border-top:1px solid rgba(10,10,10,.14);font:12px/1.6 -apple-system,Helvetica,Arial,sans-serif;color:#5C5C58">Wim Hof Center · Stroe, The Netherlands</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    mail.heading,
    "",
    ...mail.paragraphs.flatMap((p) => [p, ""]),
    ...(mail.cta ? [`${mail.cta.label}: ${mail.cta.url}`, ""] : []),
    ...(mail.footnote ? [mail.footnote, ""] : []),
    "Wim Hof Center · Stroe, The Netherlands",
  ].join("\n");
  return { html, text };
}

/** Sends through Resend. Without RESEND_API_KEY the mail is logged (and kept in MAIL_OUTBOX_DIR for tests). */
export async function sendMail(mail: Mail): Promise<boolean> {
  const to = (Array.isArray(mail.to) ? mail.to : [mail.to]).filter(Boolean);
  if (to.length === 0) return false;
  const { html, text } = renderMail(mail);

  const outbox = process.env.MAIL_OUTBOX_DIR;
  if (outbox) {
    await mkdir(outbox, { recursive: true });
    const file = path.join(outbox, `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.json`);
    await writeFile(file, JSON.stringify({ to, subject: mail.subject, text, cta: mail.cta ?? null }, null, 2));
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (!outbox) console.info(`[mail] RESEND_API_KEY not set · to ${to.join(", ")} · ${mail.subject}`);
    return Boolean(outbox);
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM(),
        to,
        subject: mail.subject,
        html,
        text,
        ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
      }),
    });
    if (!res.ok) {
      console.error(`[mail] Resend ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[mail] Resend failed", error);
    return false;
  }
}
