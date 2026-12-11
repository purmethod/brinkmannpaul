"use client";

import { useActionState } from "react";
import { FormMessage, Honeypot, SubmitButton, type FormState, EmailInput } from "@/components/form-bits";
import { sendSignInLink } from "./actions";

/** Sign in without a password: the house e-mails a link. */
export function LinkForm() {
  const [state, action] = useActionState<FormState, FormData>(sendSignInLink, null);
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <Honeypot />
      <label className="field">
        <span className="field-label">E-mail</span>
        <EmailInput className="input" type="email" name="email" autoComplete="email" inputMode="email" required defaultValue={state?.fields?.email} placeholder="you@example.com" />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sending…">E-mail me a link</SubmitButton>
      </div>
    </form>
  );
}
