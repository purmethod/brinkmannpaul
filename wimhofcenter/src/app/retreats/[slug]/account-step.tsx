"use client";

import { useActionState, useState } from "react";
import { changePassword } from "@/app/account/actions";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import type { Messages } from "@/i18n/messages/en";

/**
 * The step right after applying: the account was made with name and e-mail alone, so this device
 * knows it; a password makes it an account to sign in to anywhere, with everything at a glance.
 */
export function AccountStep({ email, hasPassword, t }: { email: string; hasPassword: boolean; t: Messages["form"] }) {
  const [state, action] = useActionState<FormState, FormData>(changePassword, null);
  // as it was when the page opened: setting the password refreshes the page, and the step then says so
  const [had] = useState(hasPassword);
  if (had) return null;
  if (state?.ok) {
    return (
      <div className="mt-8 border-t border-ink/15 pt-7" role="status" aria-live="polite">
        <p className="text-[1.25rem] font-bold leading-tight">{t.accountReady}</p>
        <p className="mt-2 text-mute">{t.accountReadyText}</p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-8 flex flex-col gap-5 border-t border-ink/15 pt-7">
      <div>
        <p className="eyebrow text-mute">{t.nextStep}</p>
        <h3 className="mt-2 text-[1.25rem] font-bold leading-tight">{t.accountTitle}</h3>
        <p className="mt-2 text-mute">{t.accountText}</p>
      </div>
      {/* for password managers: the account the password belongs to */}
      <input hidden type="email" name="username" autoComplete="username" value={email} readOnly />
      <label className="field">
        <span className="field-label">{t.password}</span>
        <input className="input" type="password" name="next" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel={t.sending}>{t.createAccount}</SubmitButton>
      </div>
    </form>
  );
}
