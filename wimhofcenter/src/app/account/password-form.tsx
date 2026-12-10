"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { changePassword } from "./actions";

/** Change the password; an account made with name and e-mail alone sets its first one. */
export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(changePassword, null);
  // once the first password is set, the next change asks for it
  const [had, setHad] = useState(hasPassword);
  if (state?.ok && !had) setHad(true);
  const first = !had;
  return (
    <form action={action} className="grid gap-8 md:grid-cols-2" key={state?.ok ? "done" : "open"}>
      <div className="md:col-span-2">
        <h2 className="title">{first ? "A password, for any device" : "Your password"}</h2>
        {first ? (
          <p className="mt-3 max-w-[52ch] text-mute">
            You signed up with your name and e-mail, so this device knows you. With a password you sign in on any other.
          </p>
        ) : null}
      </div>
      <input type="hidden" name="username" autoComplete="username" />
      {first ? null : (
        <label className="field">
          <span className="field-label">Current password</span>
          <input className="input" type="password" name="current" autoComplete="current-password" required />
        </label>
      )}
      <label className="field">
        <span className="field-label">{first ? "Password" : "New password"}</span>
        <input className="input" type="password" name="next" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
      <div className="md:col-span-2">
        <SubmitButton className="btn btn-line" pendingLabel="Saving…">{first ? "Set password" : "Change password"}</SubmitButton>
      </div>
    </form>
  );
}
