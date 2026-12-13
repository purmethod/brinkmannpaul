"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer, startSession } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { applicationNext, normEmail, submitApplication as submitRule, type ApplyOutcome } from "@/lib/db/rules";
import { mailConfigured, sendOutboxSoon } from "@/lib/outbox";
import { noPassword } from "@/lib/password";
import { filledByBot } from "@/lib/honeypot";
import { isRefusal, rescue } from "@/lib/rescue";
import { getMessages } from "@/i18n/server";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type ApplyState =
  | (NonNullable<FormState> & { outcome?: ApplyOutcome; next?: string; signed?: boolean; mailed?: boolean; rescued?: boolean })
  | null;

/**
 * Apply to teach: name, e-mail, Wim Hof Method instructor (certified or retired) or yoga teacher, a link and an
 * invitation code (from an invitation link) if there are any. A new address
 * gets an account without a password (the e-mails sign in) and this device is signed in; a known
 * address applies too, and its owner gets the e-mail.
 */
export async function submitApplication(_: ApplyState, formData: FormData): Promise<ApplyState> {
  const viewer = await getViewer();
  const f = {
    full_name: String(formData.get("full_name") ?? "").trim(),
    email: viewer ? viewer.email : normEmail(String(formData.get("email") ?? "")),
    whm: formData.get("whm_certified") ? "1" : "",
    retired: formData.get("whm_retired") ? "1" : "",
    yoga: formData.get("yoga_teacher") ? "1" : "",
    instagram: String(formData.get("instagram") ?? "").trim(),
    profile_url: String(formData.get("profile_url") ?? "").trim(),
    referral_code: String(formData.get("referral_code") ?? "").trim().toUpperCase(),
  };
  const fail = (error: string): ApplyState => ({ error, fields: f });
  if (filledByBot(formData)) return { ok: true }; // a bot filled the hidden field

  if (f.full_name.length < 2 || f.full_name.length > 120) return fail("Please enter your full name.");
  if (!EMAIL.test(f.email) || f.email.length > 200) return fail("Please enter a valid e-mail address.");
  if (!f.whm && !f.retired && !f.yoga) return fail("Tick what you are.");
  if (f.whm && f.retired) return fail("Certified or retired: tick one of the two.");
  if (f.profile_url && !/^https?:\/\//i.test(f.profile_url)) f.profile_url = `https://${f.profile_url}`;
  if (!hasStore()) return fail("Applications open soon.");
  if (!(await allowRequest(`apply:${f.email}`, 5, 60)) || !(await allowRequest(`apply-ip:${await clientIp()}`, 30, 60))) {
    return fail("Too many attempts. Please try again in an hour.");
  }

  // the confirmation e-mail and the page speak the applicant's language
  const { t } = await getMessages();
  const words = t.applyMail;
  const hash = viewer ? null : noPassword();
  let result;
  try {
    result = await transact((db, now) => {
      const r = submitRule(
        db,
        {
          full_name: f.full_name,
          email: f.email,
          whm_certified: Boolean(f.whm),
          whm_retired: Boolean(f.retired),
          yoga_teacher: Boolean(f.yoga),
          profile_url: f.profile_url || null,
          instagram: f.instagram || null,
          referral_code: f.referral_code || null,
          words,
        },
        viewer ? { userId: viewer.id } : { passwordHash: hash! },
        now,
      );
      return {
        outcome: r.outcome,
        next: r.application ? applicationNext(db, now, words) : "",
        session: !viewer && r.newUser && r.user ? { secret: db.secret, user: { id: r.user.id, password: r.user.password } } : null,
      };
    });
  } catch (error) {
    // the data cannot be reached: the application is kept and entered later, with its e-mail
    if (!isRefusal(error) && (await rescue("apply", f, error))) return { ok: true, rescued: true };
    return fail(messageOf(error));
  }

  if (result.session) await startSession(result.session.secret, result.session.user);
  sendOutboxSoon();
  if (result.outcome === "approved") {
    revalidatePath("/instructors");
    revalidatePath("/dashboard");
  }
  return { ok: true, outcome: result.outcome, next: result.next, signed: Boolean(viewer || result.session), mailed: mailConfigured() };
}
