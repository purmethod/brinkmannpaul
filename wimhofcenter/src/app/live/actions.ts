"use server";

import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { addMessage, normEmail } from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { sendOutboxSoon } from "@/lib/outbox";
import { filledByBot } from "@/lib/honeypot";
import { isRefusal, rescue } from "@/lib/rescue";
import { arrivalMonths } from "./months";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * A spot in the house for a month or longer: name, e-mail, the month of arrival and a note. It reaches
 * the admin as a message (and by mail), who answers by e-mail; nothing is booked by itself.
 */
export async function requestSpot(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = viewer ? viewer.email : normEmail(String(formData.get("email") ?? ""));
  const month = String(formData.get("month") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000);
  const fields = { full_name: fullName, email, month, note };
  if (filledByBot(formData)) return { ok: true }; // a bot filled the hidden field
  if (!arrivalMonths(todayIso()).includes(month)) return { error: "Please choose a month.", fields };
  if (!hasStore()) return { error: "Messages open soon.", fields };
  if (!(await allowRequest(`message:${email}`, 3, 60)) || !(await allowRequest(`message-ip:${await clientIp()}`, 10, 60))) {
    return { error: "Thank you, that is plenty for now. Please try again in an hour.", fields };
  }
  const [y, m] = month.split("-").map(Number);
  const message = [`Wants to live in the house: one month or longer, arriving in ${MONTHS[m - 1]} ${y}.`, note].filter(Boolean).join("\n\n");
  const f = { full_name: fullName, email, message };
  try {
    await transact((db, now) => addMessage(db, f, now));
  } catch (error) {
    if (!isRefusal(error) && (await rescue("message", f, error))) return { ok: true };
    return { error: messageOf(error), fields };
  }
  sendOutboxSoon();
  return { ok: true };
}
