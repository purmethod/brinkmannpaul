"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { changePassword } from "./actions";

export function PasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(changePassword, null);
  return (
    <form action={action} className="grid gap-8 md:grid-cols-2" key={state?.ok ? "done" : "open"}>
      <h2 className="title md:col-span-2">Your password</h2>
      <input type="hidden" name="username" autoComplete="username" />
      <label className="field">
        <span className="field-label">Current password</span>
        <input className="input" type="password" name="current" autoComplete="current-password" required />
      </label>
      <label className="field">
        <span className="field-label">New password</span>
        <input className="input" type="password" name="next" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
      <div className="md:col-span-2">
        <SubmitButton className="btn btn-line" pendingLabel="Saving…">Change password</SubmitButton>
      </div>
    </form>
  );
}
