"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState, EmailInput } from "@/components/form-bits";
import { signIn } from "./actions";

export type LoginWords = { email: string; placeholder: string; password: string; signIn: string; signingIn: string };

export function LoginForm({ next, words }: { next: string; words: LoginWords }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, null);

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="next" value={next} />
      <label className="field">
        <span className="field-label">{words.email}</span>
        <EmailInput
          className="input"
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          required
          defaultValue={state?.fields?.email}
          placeholder={words.placeholder}
        />
      </label>
      <label className="field">
        <span className="field-label">{words.password}</span>
        <input className="input" type="password" name="password" autoComplete="current-password" required />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={words.signingIn}>{words.signIn}</SubmitButton>
      </div>
    </form>
  );
}
