"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer, startSession } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { createUser, normEmail, signUp, userByEmail } from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { sendOutboxSoon } from "@/lib/outbox";
import { noPassword } from "@/lib/password";
import { filledByBot } from "@/lib/honeypot";
import { isRefusal, rescue } from "@/lib/rescue";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Apply for a weekend: name and e-mail, nothing else. A new address gets an account without a
 * password (it signs in with the links in its e-mails) and this device is signed in. A known address
 * applies too, but is not signed in here: the e-mail with the link to pay goes to its owner.
 */
export async function signUpForWeekend(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();

  const thursday = String(formData.get("thursday") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = viewer ? viewer.email : normEmail(String(formData.get("email") ?? ""));
  const fields = { full_name: fullName, email };
  if (filledByBot(formData)) return { ok: true }; // a bot filled the hidden field

  if (fullName.length < 2 || fullName.length > 120) return { error: "Please enter your full name.", fields };
  if (!viewer && (!EMAIL.test(email) || email.length > 200)) return { error: "Please enter a valid e-mail address.", fields };
  if (!hasStore()) return { error: "Applications open soon.", fields };

  if (!viewer) {
    const [byMail, byIp] = [await allowRequest(`book:${email}`, 5, 15), await allowRequest(`book-ip:${await clientIp()}`, 60, 60)];
    if (!byMail || !byIp) return { error: "Too many applications at once. Please wait a few minutes.", fields };
  }

  // an account without a password: nobody knows this one, the e-mail links sign in
  const hash = viewer ? null : noPassword();

  let result;
  try {
    result = await transact((db, now) => {
      let userId = viewer?.id;
      let signIn = false;
      if (!userId) {
        const known = userByEmail(db, email);
        userId = known ? known.id : createUser(db, { email, password: hash!, full_name: fullName }, now).id;
        signIn = !known;
      }
      const r = signUp(db, userId, thursday, { full_name: fullName }, todayIso(), now);
      const user = db.users.find((u) => u.id === userId)!;
      return {
        status: r.status,
        position: r.waitlist_position,
        isNew: r.is_new,
        slug: r.retreat.slug,
        session: signIn ? { secret: db.secret, user: { id: user.id, password: user.password } } : null,
      };
    });
  } catch (error) {
    // the data cannot be reached: the application is kept and entered later, with its e-mail
    const kept = !isRefusal(error) && /^\d{4}-\d{2}-\d{2}$/.test(thursday) && EMAIL.test(email);
    if (kept && (await rescue("weekend", { thursday, full_name: fullName, email }, error))) {
      return { ok: true, message: "rescued", fields: { email, signed: "" } };
    }
    return { error: messageOf(error), fields };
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
    fields: { email, signed: viewer || result.session ? "1" : "" },
  };
}
