"use client";

import { useActionState } from "react";
import { EmailInput, FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { addPerson } from "../actions";

/** Someone asked by message or on the phone: enter them, and they get the same e-mails as if they had applied. */
export function AddForm({ weekends }: { weekends: { thursday: string; label: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(addPerson, null);
  const v = (k: string) => state?.fields?.[k] ?? "";
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="field min-w-0">
          <span className="field-label">Weekend</span>
          <select className="input" name="thursday" required defaultValue={v("thursday")}>
            <option value="" disabled>Choose a weekend</option>
            {weekends.map((w) => (
              <option key={w.thursday} value={w.thursday}>{w.label}</option>
            ))}
          </select>
        </label>
        <label className="field min-w-0">
          <span className="field-label">Name</span>
          <input className="input" name="full_name" autoComplete="off" required minLength={2} maxLength={120} defaultValue={v("full_name")} />
        </label>
        <label className="field min-w-0">
          <span className="field-label">E-mail</span>
          <EmailInput className="input" name="email" type="email" autoComplete="off" inputMode="email" required maxLength={200} defaultValue={v("email")} />
        </label>
      </div>
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Adding…">Add to the weekend</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
