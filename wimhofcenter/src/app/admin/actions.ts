"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { requireAdmin } from "@/lib/auth";
import { getDb, messageOf, readDbNow, transact } from "@/lib/db";
import * as rules from "@/lib/db/rules";
import type { PaidStatus, PlaqueStatus } from "@/lib/db/types";
import { TEAM_SIZE } from "@/lib/db/types";
import { formatRange, formatWeekend, todayIso } from "@/lib/format";
import { siteUrl } from "@/lib/env";
import { copyStoredFile } from "@/lib/media";
import { hashPassword, newPassword, noPassword } from "@/lib/password";
import { mailConfigured, sendOutbox, sendOutboxSoon } from "@/lib/outbox";
import { deliver, smtpConfig } from "@/lib/smtp";
import { recordPaid } from "@/lib/payments";
import { connectWebhook, recentCheckouts, stripeReady } from "@/lib/stripe";
import { enterRescued } from "@/lib/rescue";

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

/** For actions without a form state: a rule that says no is logged, the page shows the unchanged state. */
async function run(change: Parameters<typeof transact>[0]) {
  try {
    await transact(change);
  } catch (error) {
    messageOf(error);
  }
}

// ── applications

export async function approveApplication(formData: FormData) {
  const viewer = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const app = (await getDb()).applications.find((a) => a.id === id);
  if (!app || app.status !== "pending") redirect(`/admin/applications/${id}`);

  // the portrait from the application becomes the profile photo
  let photoPath: string | null = null;
  if (app.photo_path && app.user_id) {
    const target = `media/${app.user_id}/portrait-${Date.now()}.${app.photo_path.split(".").pop() ?? "jpg"}`;
    if (await copyStoredFile(app.photo_path, target)) photoPath = target;
  }
  await run((db, now) => rules.approveApplication(db, id, viewer.id, now, photoPath));
  sendOutboxSoon();
  refresh();
  redirect(`/admin/applications/${id}`);
}

export async function rejectApplication(formData: FormData) {
  const viewer = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db, now) => rules.rejectApplication(db, id, viewer.id, now));
  refresh();
  redirect(`/admin/applications/${id}`);
}

// ── weekends

export async function cancelRetreat(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db, now) => rules.cancelRetreat(db, id, now));
  sendOutboxSoon();
  refresh();
}

export async function reopenRetreat(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db, now) => rules.reopenRetreat(db, id, now));
  refresh();
}

export async function releaseLead(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db, now) => rules.releaseLead(db, id, now));
  sendOutboxSoon();
  refresh();
}

export async function setPrice(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const raw = String(formData.get("price") ?? "").trim().replace(",", ".");
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(raw)) return { error: "Enter the price of a place in euros, for example 1400." };
  const cents = Math.round(Number(raw) * 100);
  try {
    await transact((db, now) => rules.setPrice(db, cents, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh();
  return { ok: true, message: `A place costs ${rules.euros(cents)} now, on every weekend ahead.` };
}

export async function setBeds(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const beds = Number(String(formData.get("beds") ?? "").trim());
  try {
    await transact((db, now) => rules.setBeds(db, beds, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  sendOutboxSoon();
  refresh();
  return { ok: true, message: `The house sleeps ${beds}: ${rules.placesFor(beds)} places for participants each weekend, ${rules.stayBeds()} for stays of a week or longer, ${TEAM_SIZE} for the team.` };
}

/** How many weekends ahead take applications: a number, or every weekend ("all"). */
/** The next group video call with new instructors: date and time on the house's clock, and the link. */
export async function setCall(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const clear = formData.get("clear") === "1";
  const at = clear ? null : String(formData.get("at") ?? "").trim() || null;
  const link = String(formData.get("link") ?? "").trim() || null;
  try {
    await transact((db, now) => rules.setCall(db, at, link, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  revalidatePath("/admin/applications");
  revalidatePath("/me");
  return { ok: true, message: at ? "Saved. New applicants read the date right away." : "No call is set now." };
}

/** What was kept during an outage, entered now instead of with the next daily run. */
export async function enterRescuedNow() {
  await requireAdmin();
  await enterRescued();
  sendOutboxSoon();
  revalidatePath("/", "layout");
}

/** Every applicant who waits gets the invitation to the next call, once. */
export async function inviteToCall(): Promise<FormState> {
  await requireAdmin();
  let count = 0;
  try {
    count = await transact((db, now) => rules.inviteToCall(db, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  sendOutboxSoon();
  revalidatePath("/admin", "layout");
  revalidatePath("/me");
  const who = count === 1 ? "1 applicant" : `${count} applicants`;
  return {
    ok: true,
    message: mailConfigured()
      ? `Invited ${who}. The e-mails are on their way.`
      : `Invited ${who}. They see the link in their account; the e-mails wait in Admin → Mail, to send from your own mail.`,
  };
}

export async function setArrivalNote(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const note = String(formData.get("note") ?? "");
  try {
    await transact((db, now) => rules.setArrivalNote(db, note, now));
  } catch (error) {
    return { error: messageOf(error), fields: { note } };
  }
  refresh();
  return {
    ok: true,
    message: note.trim()
      ? `Saved. Everyone with a place gets it ${rules.ARRIVAL_DAYS} days before their weekend.`
      : "Removed. No arrival e-mail goes out.",
  };
}

export async function setAfterNote(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const note = String(formData.get("note") ?? "");
  try {
    await transact((db, now) => rules.setAfterNote(db, note, now));
  } catch (error) {
    return { error: messageOf(error), fields: { note } };
  }
  refresh();
  return { ok: true, message: note.trim() ? "Saved. Everyone who had a place gets it the day after their weekend." : "Removed. No e-mail goes out after a weekend." };
}

export async function setOpenWeekends(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const raw = String(formData.get("open") ?? "").trim().toLowerCase();
  const count = raw === "" || raw === "all" ? null : Number(raw);
  if (count !== null && !Number.isInteger(count)) return { error: "Enter a number of weekends, or leave it empty for all." };
  try {
    await transact((db, now) => rules.setOpenWeekends(db, count, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh();
  return {
    ok: true,
    message: count === null ? "Every weekend ahead takes applications." : `The next ${count === 1 ? "weekend takes" : `${count} weekends take`} applications. The ones after show “Opens soon”.`,
  };
}

/** The house is taken on these days: a whole weekend (its Thursday), or a first and a last day. */
export async function blockDays(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireAdmin();
  const thursday = String(formData.get("thursday") ?? "");
  const start = thursday || String(formData.get("start") ?? "");
  const end = thursday ? rules.weekendEnd(thursday) : String(formData.get("end") ?? "") || start;
  const note = String(formData.get("note") ?? "");
  try {
    await transact((db, now) => rules.blockDays(db, start, end, note, viewer.id, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh();
  return { ok: true, message: `${formatRange(start, end)} is booked.` };
}

export async function releaseBlock(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db) => rules.releaseBlock(db, id));
  refresh();
}

// ── the outbox

export async function sendMailNow(): Promise<FormState> {
  await requireAdmin();
  if (!mailConfigured()) return { error: "No mailbox is set up yet (SMTP_URL in Vercel)." };
  const out = await sendOutbox();
  refresh();
  if (out.error && !out.sent) return { error: out.error };
  return { ok: true, message: out.sent || out.failed ? `${out.sent} sent${out.failed ? `, ${out.failed} not (${out.error})` : ""}.` : "Nothing waiting." };
}

/** A test mail to the admin, sent at once and not kept: shows whether the mailbox settings work. */
export async function sendTestMail(): Promise<FormState> {
  const viewer = await requireAdmin();
  let config;
  try {
    config = smtpConfig();
  } catch (error) {
    return { error: `SMTP_URL is not right: ${(error as Error).message}` };
  }
  if (!config) return { error: "No mailbox is set up yet (SMTP_URL in Vercel)." };
  const [r] = await deliver(config, [
    {
      id: "test",
      to: viewer.email,
      subject: "Test: the Wim Hof Center sends mail",
      body: `This test went out from ${config.from} through ${config.host}. The house's mails reach people.\n\nWim Hof Center\n`,
    },
  ]);
  return r?.ok
    ? { ok: true, message: `Sent to ${viewer.email}. If it is not in the inbox in a minute, look in spam: then add SPF and DKIM.` }
    : { error: `Not sent: ${r?.error ?? "no answer"}. Check SMTP_URL (user, password, host, port) and MAIL_FROM.` };
}

/** Sets up the Stripe webhook for this site, so each payment is recorded the moment it is made. */
export async function connectStripe(): Promise<FormState> {
  await requireAdmin();
  try {
    const url = await connectWebhook();
    revalidatePath("/admin");
    return { ok: true, message: `Connected: Stripe reports each payment to ${url}.` };
  } catch (error) {
    console.error("[stripe connect]", error instanceof Error ? error.message : error);
    return { error: `Not connected: ${error instanceof Error ? error.message : "no answer from Stripe"}.` };
  }
}

export async function retryMail(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db) => rules.retryMail(db, id));
  sendOutboxSoon();
  refresh();
}

/** Sent from the admin's own mailbox: the outbox leaves it. */
export async function markSentByHand(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db, now) => rules.sentByHand(db, id, now));
  refresh();
}

/** A sign-in link for one account, for the admin to pass on (7 days). */
export async function makeSignInLink(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const db = await readDbNow();
  if (!rules.userById(db, id)) return { error: "Account not found." };
  const now = new Date().toISOString();
  return { ok: true, message: rules.signInLink(db, id, now, rules.homeOf(db, id)).replace(rules.SITE, siteUrl()) };
}

// ── registrations

export async function setPaidStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("paid_status") ?? "unpaid") as PaidStatus;
  await run((db, now) => rules.setPaidStatus(db, id, status, now));
  refresh();
}

/** Someone asked by message or phone: the admin enters them for a weekend, with the same e-mails as their own application. */
export async function addPerson(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const fields = {
    thursday: String(formData.get("thursday") ?? ""),
    full_name: String(formData.get("full_name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
  };
  const hash = noPassword();
  try {
    const out = await transact((db, now) => rules.addPerson(db, fields, hash, todayIso(), now));
    sendOutboxSoon();
    refresh();
    const name = out.registration.full_name;
    const when = formatWeekend(out.retreat.starts_on, true);
    if (!out.is_new) return { ok: true, message: `${name} is already signed up for ${when}.` };
    return {
      ok: true,
      message:
        out.status === "confirmed"
          ? `${name} has a place for ${when}. The e-mail with the next step is on its way.`
          : `${name} is number ${out.waitlist_position} on the waiting list for ${when}, and has an e-mail saying so.`,
    };
  } catch (error) {
    return { error: messageOf(error), fields };
  }
}

export async function adminCancelRegistration(formData: FormData) {
  const viewer = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db, now) => rules.cancelRegistration(db, id, { id: viewer.id, admin: true }, now));
  sendOutboxSoon();
  refresh();
}

// ── instructors and accounts

export async function setInstructorStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = formData.get("status") === "approved" ? "approved" : "rejected";
  await run((db, now) => rules.setInstructorStatus(db, id, status, now));
  refresh();
}

/** A new password for someone who forgot theirs. Shown once, here; the admin passes it on. */
/** Removes a guest or applicant on their request; what the books need stays. */
export async function forgetPerson(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  let result: { email: string; kept: number };
  try {
    result = await transact((db, now) => rules.forgetPerson(db, id, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  sendOutboxSoon();
  // no refresh: the row stays and says what was done; the next visit lists the person no more
  return {
    ok: true,
    message: `Removed ${result.email}${result.kept ? `. Kept for the books: ${result.kept === 1 ? "1 paid support" : `${result.kept} paid supports`}` : ""}. Copies in the daily backups go after 30 days.`,
  };
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const password = newPassword();
  const hash = await hashPassword(password);
  try {
    await transact((db, now) => rules.setPassword(db, id, hash, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  return { ok: true, message: password };
}

// ───────────── help build the center

/** Review a paid place: correct the text, accept it, mark it as on the house, or cancel it. */
export async function updatePlaque(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as PlaqueStatus;
  const inscription = String(formData.get("inscription") ?? "");
  try {
    await transact((db, now) => rules.updatePlaque(db, id, status, inscription, now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh();
  return { ok: true, message: status === "cancelled" ? "Cancelled. Refund the payment in Stripe." : "Saved." };
}

/** How many places a spot has, and what one costs. */
export async function updateSpot(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const key = String(formData.get("key") ?? "");
  const places = Number(String(formData.get("places") ?? "").trim());
  const euros = Number(String(formData.get("price") ?? "").trim());
  if (!Number.isInteger(euros) || euros < 1 || euros > 100000) return { error: "Price: whole euros from 1 to 100,000." };
  try {
    await transact((db) => rules.updateSpot(db, key, places, euros * 100));
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh();
  return { ok: true, message: "Saved." };
}

export async function markMessage(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== "new" && status !== "answered" && status !== "archived") return;
  await run((db) => rules.markMessage(db, id, status));
  refresh();
}

export async function deleteMessage(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await run((db) => rules.deleteMessage(db, id));
  refresh();
}

export async function markIdea(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== "new" && status !== "read" && status !== "archived") return;
  await run((db) => rules.markIdea(db, id, status));
  refresh();
}

/** Payments the house may have missed (no webhook, a closed tab): asked from Stripe, recorded once. */
export async function checkPayments(): Promise<FormState> {
  await requireAdmin();
  if (!stripeReady()) return { error: "Stripe is not connected." };
  let found = 0;
  try {
    for (const session of await recentCheckouts(7)) {
      if (session.payment_status === "paid" && (await recordPaid(session))) found++;
    }
  } catch (error) {
    return { error: messageOf(error, "Stripe could not be reached. Please try again.") };
  }
  refresh();
  return { ok: true, message: found ? `${found} payment${found === 1 ? "" : "s"} recorded.` : "Everything is up to date." };
}

// ── Airbnb: the weekend retreats on Airbnb too

export async function addAirbnbCalendar(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const { syncAirbnb, testOrigin } = await import("@/lib/airbnb");
  const label = String(formData.get("label") ?? "");
  const url = String(formData.get("url") ?? "");
  const places = Number(formData.get("places") ?? 1);
  try {
    await transact((db, now) => rules.addAirbnbCalendar(db, { label, url, places }, now, testOrigin()));
  } catch (error) {
    return { error: messageOf(error), fields: { label, url, places: String(places) } };
  }
  const read = await syncAirbnb(true);
  refresh();
  return read.failed
    ? { ok: true, message: `${label.trim()} is added, but Airbnb's calendar could not be read yet. See below.` }
    : { ok: true, message: `${label.trim()} is added and its Airbnb calendar is read. Now give Airbnb the house's link below.` };
}

export async function removeAirbnbCalendar(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await run((db, now) => rules.removeAirbnbCalendar(db, id, now));
  refresh();
}

export async function readAirbnbNow(): Promise<FormState> {
  await requireAdmin();
  const { syncAirbnb } = await import("@/lib/airbnb");
  const read = await syncAirbnb(true);
  refresh();
  if (!read.read && !read.failed) return { ok: true, message: "No Airbnb listing yet." };
  return read.failed ? { error: `${read.failed} of the calendars could not be read. See below.` } : { ok: true, message: "Airbnb's calendars are read." };
}
