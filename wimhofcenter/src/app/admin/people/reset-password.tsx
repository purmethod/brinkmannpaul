"use client";

import { useActionState } from "react";
import { SubmitButton, type FormState } from "@/components/form-bits";
import { resetPassword } from "../actions";

export function ResetPassword({ id, name }: { id: string; name: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetPassword, null);
  if (state?.ok) {
    return (
      <p className="text-[14px]" role="status">
        New password: <span className="meta select-all text-[15px]">{state.message}</span>
        <span className="block text-mute">Pass it on to {name}. Shown once.</span>
      </p>
    );
  }
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`A new password for ${name}? The old one stops working at once.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="link text-[14px]" pendingLabel="One moment…">New password</SubmitButton>
      {state?.error ? <p className="field-error">{state.error}</p> : null}
    </form>
  );
}
