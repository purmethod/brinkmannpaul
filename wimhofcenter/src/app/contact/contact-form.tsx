"use client";

import { useActionState } from "react";
import { FormMessage, Honeypot, SubmitButton, type FormState, EmailInput } from "@/components/form-bits";
import { sendMessage } from "./actions";

/** Name, e-mail and a question. Signed in, the e-mail is the account's. */
export function ContactForm({ email, defaultName }: { email: string | null; defaultName: string }) {
  const [state, action] = useActionState<FormState, FormData>(sendMessage, null);
  if (state?.ok) {
    return (
      <div className="notice" role="status">
        <p className="font-serif text-[1.6rem] leading-tight">Thank you. Your message is with us.</p>
        <p className="mt-3 text-mute">We answer by e-mail, usually within a few days.</p>
      </div>
    );
  }
  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;
  return (
    <form action={action} className="flex flex-col gap-7">
      <Honeypot />
      <label className="field">
        <span className="field-label">Name</span>
        <input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={v("full_name", defaultName)} />
      </label>
      {email ? (
        <div className="field">
          <span className="field-label">E-mail</span>
          <p className="input flex items-center text-mute">{email}</p>
        </div>
      ) : (
        <label className="field">
          <span className="field-label">E-mail</span>
          <EmailInput className="input" type="email" name="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} placeholder="you@example.com" />
        </label>
      )}
      <label className="field">
        <span className="field-label">Your message</span>
        <textarea className="input min-h-40 py-3" name="message" required minLength={5} maxLength={3000} defaultValue={v("message")} />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sending…">Send</SubmitButton>
      </div>
    </form>
  );
}
