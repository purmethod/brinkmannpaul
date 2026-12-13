"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { changePassword } from "./actions";
import type { Messages } from "@/i18n";

/** Change the password; an account made with name and e-mail alone sets its first one. */
export function PasswordForm({ hasPassword, words }: { hasPassword: boolean; words: Messages["account"] }) {
  const [state, action] = useActionState<FormState, FormData>(changePassword, null);
  // once the first password is set, the next change asks for it
  const [had, setHad] = useState(hasPassword);
  if (state?.ok && !had) setHad(true);
  const first = !had;
  return (
    <form action={action} className="grid gap-8 md:grid-cols-2" key={state?.ok ? "done" : "open"}>
      <div className="md:col-span-2">
        <h2 className="title">{first ? words.firstTitle : words.title}</h2>
        {first ? (
          <p className="mt-3 max-w-[52ch] text-mute">{words.firstText}</p>
        ) : null}
      </div>
      <input type="hidden" name="username" autoComplete="username" />
      {first ? null : (
        <label className="field">
          <span className="field-label">{words.current}</span>
          <input className="input" type="password" name="current" autoComplete="current-password" required />
        </label>
      )}
      <label className="field">
        <span className="field-label">{first ? words.password : words.newPassword}</span>
        <input className="input" type="password" name="next" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
      <div className="md:col-span-2">
        <SubmitButton className="btn btn-line" pendingLabel={words.saving}>{first ? words.set : words.change}</SubmitButton>
      </div>
    </form>
  );
}
