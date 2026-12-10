"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer, startSession } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { createUser, normEmail, signUp, userByEmail } from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { sendOutboxSoon } from "@/lib/outbox";
import { hashPassword, passwordProblem } from "@/lib/password";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Sign up for a weekend, for free. Signed in: for yourself. New here: name, e-mail, phone and a
 * password; the account is made with the sign-up and this device is signed in. A known e-mail signs in first.
 */
export async function signUpForWeekend(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();

  const thursday = String(formData.get("thursday") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = viewer ? viewer.email : normEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const health = formData.get("health") === "on";
  const waiver = formData.get("waiver") === "on";
  const fields = { full_name: fullName, phone, email };

  if (fullName.length < 2 || fullName.length > 120) return { error: "Please enter your full name.", fields };
  if (!viewer && (!EMAIL.test(email) || email.length > 200)) return { error: "Please enter a valid e-mail address.", fields };
  if (!/^[+0-9 ()./-]{5,40}$/.test(phone)) return { error: "Please enter a phone number we can reach you on.", fields };
  if (!viewer) {
    const problem = passwordProblem(password);
    if (problem) return { error: problem, fields };
  }
  if (!health) return { error: "Please confirm the health statement.", fields };
  if (!waiver) return { error: "Please accept the liability waiver.", fields };
  if (!hasStore()) return { error: "Applications open soon.", fields };

  if (!viewer) {
    const [byMail, byIp] = [await allowRequest(`book:${email}`, 5, 15), await allowRequest(`book-ip:${await clientIp()}`, 20, 60)];
    if (!byMail || !byIp) return { error: "Too many applications at once. Please wait a few minutes.", fields };
  }

  const hash = viewer ? null : await hashPassword(password);
  const input = { full_name: fullName, phone, health, waiver };

  let result;
  try {
    result = await transact((db, now) => {
      let userId = viewer?.id;
      if (!userId) {
        if (userByEmail(db, email)) return { known: true as const };
        userId = createUser(db, { email, password: hash!, full_name: fullName, phone }, now).id;
      }
      const r = signUp(db, userId, thursday, input, todayIso(), now);
      const user = db.users.find((u) => u.id === userId)!;
      const retreat = r.retreat;
      return {
        known: false as const,
        status: r.status,
        position: r.waitlist_position,
        isNew: r.is_new,
        slug: retreat.slug,
        session: viewer ? null : { secret: db.secret, user: { id: user.id, password: user.password } },
      };
    });
  } catch (error) {
    return { error: messageOf(error), fields };
  }

  if (result.known) {
    return { error: "This e-mail already has an account. Please sign in to apply.", fields: { ...fields, known: "1" } };
  }
  if (result.session) await startSession(result.session.secret, result.session.user);
  sendOutboxSoon();

  revalidatePath("/retreats");
  revalidatePath(`/retreats/${result.slug}`);
  revalidatePath("/");
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: !result.isNew ? "already" : result.status === "confirmed" ? "confirmed" : `waitlisted:${result.position ?? ""}`,
    fields: { email },
  };
}
