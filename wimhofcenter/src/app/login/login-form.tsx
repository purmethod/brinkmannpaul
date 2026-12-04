"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { requestLoginLink } from "./actions";

export function LoginForm({ next, cta = "Send link" }: { next: string; cta?: string }) {
  const [state, action] = useActionState<FormState, FormData>(requestLoginLink, null);

  if (state?.ok) {
    return (
      <div className="notice" role="status">
        <p className="font-serif text-[1.6rem] leading-tight">Check your inbox.</p>
        <p className="mt-2 text-mute">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="next" value={next} />
      <label className="field">
        <span className="field-label">E-mail</span>
        <input
          className="input"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state?.fields?.email}
          placeholder="you@example.com"
        />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sending…">{cta}</SubmitButton>
      </div>
    </form>
  );
}
