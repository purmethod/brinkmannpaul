"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { setupFirstAdmin } from "@/app/account/actions";

export function SetupForm() {
  const [state, action] = useActionState<FormState, FormData>(setupFirstAdmin, null);
  const v = (k: string) => state?.fields?.[k] ?? "";
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <label className="field">
        <span className="field-label">Setup code</span>
        <input className="input" name="code" autoComplete="off" required />
      </label>
      <label className="field">
        <span className="field-label">Your name</span>
        <input className="input" name="full_name" autoComplete="name" required defaultValue={v("full_name")} />
      </label>
      <label className="field">
        <span className="field-label">E-mail</span>
        <input className="input" type="email" name="email" autoComplete="username" required defaultValue={v("email")} />
      </label>
      <label className="field">
        <span className="field-label">Password</span>
        <input className="input" type="password" name="password" autoComplete="new-password" required minLength={8} />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Setting up…">Become the admin</SubmitButton>
      </div>
    </form>
  );
}
