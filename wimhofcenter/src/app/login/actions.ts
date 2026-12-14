"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { clientIp, homeFor, safeNext, startSession } from "@/lib/auth";
import { allowRequest, getDb, hasStore, messageOf, transact } from "@/lib/db";
import { createUser, instructorOf, mailSignInLink, normEmail, setNewsletter, userByEmail } from "@/lib/db/rules";
import type { Db, User } from "@/lib/db/types";
import { mailConfigured, sendOutboxSoon } from "@/lib/outbox";
import { hasPassword, noPassword, verifyPassword } from "@/lib/password";
import { filledByBot } from "@/lib/honeypot";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const homeOf = (db: Db, user: User, next: string) => {
  if (next !== "/account") return next;
  const i = instructorOf(db, user.id);
  return homeFor({ role: user.role, instructor: i ? { slug: i.slug, displayName: i.display_name, status: i.status } : null });
};

/**
 * One door (Paul): name, e-mail and a tick for the newsletter, once a month. The house sees whether the
 * address has an account. A new one gets it at once and this device is signed in. A known one is never
 * signed in on its address alone: with a password, the password is asked; without, the link to sign in
 * goes to the address (while the house has no mailbox, the house sends it on request).
 *
 * The answer's `fields.stage` tells the form what comes next: "password", "sent" (the link is on its
 * way) or "known" (write to the house).
 */
export async function enter(_: FormState, formData: FormData): Promise<FormState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = normEmail(String(formData.get("email") ?? ""));
  const newsletter = formData.get("newsletter") === "on";
  const password = String(formData.get("password") ?? "");
  const byLink = formData.get("via") === "link";
  const next = safeNext(String(formData.get("next") ?? ""));
  const fields = { full_name: fullName, email, newsletter: newsletter ? "on" : "" };
  if (filledByBot(formData)) return { ok: true, fields: { ...fields, stage: "sent" } }; // a bot filled the hidden field

  if (!EMAIL.test(email) || email.length > 200) return { error: "Please enter a valid e-mail address.", fields };
  if (fullName.length > 120) return { error: "Please enter your name.", fields };
  if (!hasStore()) return { error: "Sign-in opens soon.", fields };

  const ip = await clientIp();
  if (!(await allowRequest(`enter:${email}`, 20, 15)) || !(await allowRequest(`enter-ip:${ip}`, 60, 15))) {
    return { error: "Too many attempts. Please wait a few minutes.", fields };
  }

  let db: Db;
  try {
    db = await getDb();
  } catch (error) {
    return { error: messageOf(error), fields };
  }
  const known = userByEmail(db, email);

  // a new address: the account is made, and this device is signed in
  if (!known) {
    if (fullName.length < 2) return { error: "Please enter your name.", fields };
    let made;
    try {
      made = await transact((db, now) => {
        if (userByEmail(db, email)) return null; // made a moment ago
        const user = createUser(db, { email, password: noPassword(), full_name: fullName, newsletter }, now);
        return { secret: db.secret, user };
      });
    } catch (error) {
      return { error: messageOf(error), fields };
    }
    if (!made) return { ok: true, fields: { ...fields, stage: "known" } };
    await startSession(made.secret, made.user);
    redirect(homeOf(db, made.user, next));
  }

  // a known address with a password: the password, unless a link is asked for
  const withPassword = hasPassword(known.password);
  const stage = withPassword ? "password" : "known";
  if (withPassword && !byLink) {
    if (!password) return { ok: true, fields: { ...fields, stage } };
    // guessing a password: 8 tries in 15 minutes, as before
    if (!(await allowRequest(`login:${email}`, 8, 15))) return { error: "Too many attempts. Please wait a few minutes.", fields: { ...fields, stage } };
    if (!(await verifyPassword(password, known.password))) return { error: "E-mail or password is not right.", fields: { ...fields, stage } };
    if (newsletter && !known.newsletter_at) {
      await transact((db, now) => setNewsletter(db, known.id, true, now)).catch((e) => console.error("[enter] newsletter", e));
    }
    await startSession(db.secret, known);
    redirect(homeOf(db, known, next));
  }

  // without a password: the link by e-mail, or a word to the house while it has no mailbox
  if (!mailConfigured()) return { ok: true, fields: { ...fields, stage: "known" } };
  if (!(await allowRequest(`link:${email}`, 3, 15)) || !(await allowRequest(`link-ip:${ip}`, 20, 15))) {
    return { error: "Too many links asked for. Please wait a few minutes.", fields: { ...fields, stage } };
  }
  await transact((db, now) => mailSignInLink(db, email, now)).catch((e) => console.error("[link]", e));
  sendOutboxSoon();
  return { ok: true, fields: { ...fields, stage: "sent" } };
}
