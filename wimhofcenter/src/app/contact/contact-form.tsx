"use client";

import { useActionState } from "react";
import { FormMessage, Honeypot, SubmitButton, type FormState, EmailInput } from "@/components/form-bits";
import { sendMessage } from "./actions";
import type { Messages } from "@/i18n/messages/en";

/** Name, e-mail and a question. Signed in, the e-mail is the account's. */
export function ContactForm({
  email,
  defaultName,
  t,
}: {
  email: string | null;
  defaultName: string;
  /** the words in the visitor's language, from the server */
  t: Pick<Messages, "contact" | "form">;
}) {
  const [state, action] = useActionState<FormState, FormData>(sendMessage, null);
  if (state?.ok) {
    return (
      <div className="notice" role="status">
        <p className="text-[1.5rem] font-bold leading-tight">{t.contact.thanks}</p>
        <p className="mt-3 text-mute">{t.contact.thanksText}</p>
      </div>
    );
  }
  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;
  return (
    <form action={action} className="flex flex-col gap-7">
      <Honeypot />
      <label className="field">
        <span className="field-label">{t.form.name}</span>
        <input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={v("full_name", defaultName)} />
      </label>
      {email ? (
        <div className="field">
          <span className="field-label">{t.form.email}</span>
          <p className="input flex items-center text-mute">{email}</p>
        </div>
      ) : (
        <label className="field">
          <span className="field-label">{t.form.email}</span>
          <EmailInput className="input" type="email" name="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} placeholder="you@example.com" />
        </label>
      )}
      <label className="field">
        <span className="field-label">{t.contact.message}</span>
        <textarea className="input min-h-40 py-3" name="message" required minLength={5} maxLength={3000} defaultValue={v("message")} />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={t.form.sending}>{t.contact.send}</SubmitButton>
      </div>
    </form>
  );
}
