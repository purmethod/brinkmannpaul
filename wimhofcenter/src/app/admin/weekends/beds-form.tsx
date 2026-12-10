"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { setBeds } from "../actions";

export function BedsForm({ beds }: { beds: number }) {
  const [state, action] = useActionState<FormState, FormData>(setBeds, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <label className="field w-32">
          <span className="field-label">Beds</span>
          <input className="input" type="number" inputMode="numeric" name="beds" min={4} max={200} required defaultValue={beds} />
        </label>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save</SubmitButton>
      </div>
      <p className="field-hint">Three beds go to the instructors; the rest are the places of each weekend. Weekends no instructor has taken on yet change with it.</p>
      <FormMessage state={state} />
    </form>
  );
}
