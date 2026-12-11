"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { clientIp, homeFor, safeNext, startSession } from "@/lib/auth";
import { allowRequest, getDb, hasStore, messageOf } from "@/lib/db";
import { instructorOf, mailSignInLink, normEmail, userByEmail } from "@/lib/db/rules";
import { transact } from "@/lib/db";
import { mailConfigured, sendOutboxSoon } from "@/lib/outbox";
import { verifyPassword } from "@/lib/password";
import { filledByBot } from "@/lib/honeypot";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** Checked when the address has no account, so both answers take the same time. */
const NOBODY = `s1$AAAAAAAAAAAAAAAAAAAAAA$${"0".repeat(64)}`;

/** No password: a sign-in link by e-mail. The answer is the same whether the address has an account or not. */
export async function sendSignInLink(_: FormState, formData: FormData): Promise<FormState> {
  const email = normEmail(String(formData.get("email") ?? ""));
  const fields = { email };
  if (filledByBot(formData)) return { ok: true, message: "If this address has an account, the link is on its way. It works for 7 days." };
  if (!EMAIL.test(email) || email.length > 200) return { error: "Please enter a valid e-mail address.", fields };
  if (!hasStore()) return { error: "Sign-in opens soon.", fields };
  if (!mailConfigured()) {
    return { error: `Links by e-mail start soon. On the device you applied on, set a password; or write to us on the contact page and the house sends you a link to sign in.`, fields };
  }
  const ip = await clientIp();
  if (!(await allowRequest(`link:${email}`, 3, 15)) || !(await allowRequest(`link-ip:${ip}`, 20, 15))) {
    return { error: "Too many links asked for. Please wait a few minutes.", fields };
  }
  await transact((db, now) => mailSignInLink(db, email, now)).catch((e) => console.error("[link]", e));
  sendOutboxSoon();
  return { ok: true, message: "If this address has an account, the link is on its way. It works for 7 days.", fields };
}

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const email = normEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));
  const fields = { email };
  if (!EMAIL.test(email) || email.length > 200) return { error: "Please enter a valid e-mail address.", fields };
  if (!password) return { error: "Please enter your password.", fields };
  if (!hasStore()) return { error: "Sign-in opens soon.", fields };

  const ip = await clientIp();
  if (!(await allowRequest(`login:${email}`, 8, 15)) || !(await allowRequest(`login-ip:${ip}`, 40, 15))) {
    return { error: "Too many attempts. Please wait a few minutes.", fields };
  }

  let db;
  try {
    db = await getDb();
  } catch (error) {
    return { error: messageOf(error), fields };
  }
  const user = userByEmail(db, email);
  const ok = await verifyPassword(password, user?.password ?? NOBODY);
  if (!user || !ok) return { error: "E-mail or password is not right.", fields };

  await startSession(db.secret, user);
  const i = instructorOf(db, user.id);
  const instructor = i ? { slug: i.slug, displayName: i.display_name, status: i.status } : null;
  redirect(next === "/account" ? homeFor({ role: user.role, instructor }) : next);
}
