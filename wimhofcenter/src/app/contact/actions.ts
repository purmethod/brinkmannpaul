"use server";

import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { addMessage, normEmail } from "@/lib/db/rules";
import { sendOutboxSoon } from "@/lib/outbox";
import { filledByBot } from "@/lib/honeypot";
import { isRefusal, rescue } from "@/lib/rescue";

/** A question for the house: kept for the admin, who answers by e-mail. */
export async function sendMessage(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const f = {
    full_name: String(formData.get("full_name") ?? "").trim(),
    email: viewer ? viewer.email : normEmail(String(formData.get("email") ?? "")),
    message: String(formData.get("message") ?? "").trim(),
  };
  const fail = (error: string): FormState => ({ error, fields: f });
  if (filledByBot(formData)) return { ok: true }; // a bot filled the hidden field
  if (!hasStore()) return fail("Messages open soon.");
  if (!(await allowRequest(`message:${f.email}`, 3, 60)) || !(await allowRequest(`message-ip:${await clientIp()}`, 10, 60))) {
    return fail("Thank you, that is plenty for now. Please try again in an hour.");
  }
  try {
    await transact((db, now) => addMessage(db, f, now));
  } catch (error) {
    // the data cannot be reached: the message is kept and reaches the admin later
    if (!isRefusal(error) && (await rescue("message", f, error))) return { ok: true };
    return fail(messageOf(error));
  }
  sendOutboxSoon();
  return { ok: true };
}
