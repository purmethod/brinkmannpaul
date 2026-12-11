"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { connectStripe } from "./actions";

export function ConnectStripe() {
  const [state, action] = useActionState<FormState, FormData>(async () => connectStripe(), null);
  return (
    <form action={action} className="mt-3 flex flex-col gap-3">
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Connecting…">Connect Stripe</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
