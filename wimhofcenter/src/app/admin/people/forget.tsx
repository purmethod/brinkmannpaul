"use client";

import { useActionState } from "react";
import { SubmitButton, type FormState } from "@/components/form-bits";
import { forgetPerson } from "../actions";

/** On request: the account and everything the house holds about the person, except what the books need. */
export function Forget({ id, name }: { id: string; name: string }) {
  const [state, action] = useActionState<FormState, FormData>(forgetPerson, null);
  if (state?.ok) return <p className="text-[14px]" role="status">{state.message}</p>;
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Remove ${name} and what the house holds about them: account, places, applications, messages, mails? This cannot be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="link text-[14px] text-mute" pendingLabel="Removing…">Remove on request</SubmitButton>
      {state?.error ? <p className="field-error" role="alert">{state.error}</p> : null}
    </form>
  );
}
