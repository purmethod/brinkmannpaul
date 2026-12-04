"use server";

import type { FormState } from "@/components/form-bits";
import { isConfigured } from "@/lib/env";
import { allowLoginRequest, createLoginLink, safeNext } from "@/lib/login-link";
import { sendMail } from "@/lib/mail";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function requestLoginLink(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = safeNext(String(formData.get("next") ?? ""));
  if (!EMAIL.test(email) || email.length > 200) {
    return { error: "Please enter a valid e-mail address.", fields: { email } };
  }
  if (!isConfigured) return { error: "Sign-in opens soon." };

  try {
    if (!(await allowLoginRequest(email))) {
      return { error: "Too many links requested. Please wait a few minutes.", fields: { email } };
    }
    const link = await createLoginLink(email, next);
    const sent = await sendMail({
      to: email,
      subject: "Your sign-in link",
      heading: "Welcome to the house.",
      paragraphs: ["Use this link to sign in. It works once and expires in one hour."],
      cta: { label: "Sign in", url: link },
      footnote: "If you did not ask for this, you can ignore this e-mail.",
    });
    if (!sent) return { error: "We could not send the e-mail. Please try again.", fields: { email } };
  } catch (error) {
    console.error("[login]", error);
    return { error: "Something went wrong. Please try again.", fields: { email } };
  }
  return { ok: true, message: `We sent a link to ${email}. Open it on this device to continue.`, fields: { email } };
}
