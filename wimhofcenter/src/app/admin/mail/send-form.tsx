"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { sendMailNow, sendTestMail } from "../actions";

export function SendForm() {
  const [state, action] = useActionState<FormState, FormData>(async () => sendMailNow(), null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Sending…">Send now</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function TestForm() {
  const [state, action] = useActionState<FormState, FormData>(async () => sendTestMail(), null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Sending…">Send me a test mail</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
