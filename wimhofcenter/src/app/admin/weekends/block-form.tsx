"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { blockDays } from "../actions";

/** Marks a weekend as booked (the house is taken), with a note only the admin sees. */
export function BlockForm({ weekends }: { weekends: { thursday: string; label: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(blockDays, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="field min-w-56 flex-1">
          <span className="field-label">Weekend</span>
          <select className="input" name="thursday" required defaultValue="">
            <option value="" disabled>Choose a weekend</option>
            {weekends.map((w) => (
              <option key={w.thursday} value={w.thursday}>{w.label}</option>
            ))}
          </select>
        </label>
        <label className="field min-w-56 flex-1">
          <span className="field-label">Note (only for you)</span>
          <input className="input" name="note" maxLength={200} placeholder="Booked by …" />
        </label>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Saving…">Mark as booked</SubmitButton>
      </div>
      <p className="field-hint">The public sees &ldquo;Booked&rdquo;, nothing more. Weekends with sign-ups are not in the list: cancel them first.</p>
      <FormMessage state={state} />
    </form>
  );
}
