"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { setArrivalNote } from "../actions";

/** The note for arrival, mailed a week before each weekend to everyone with a place. */
export function ArrivalForm({ note, days, max }: { note: string; days: number; max: number }) {
  const [state, action] = useActionState<FormState, FormData>(setArrivalNote, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="field">
        <span className="field-label">For arrival</span>
        <textarea
          className="input min-h-48 py-3"
          name="note"
          maxLength={max}
          placeholder="The address, how to get there, when to arrive on Thursday, what to bring."
          defaultValue={state?.fields?.note ?? note}
        />
      </label>
      <div>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save</SubmitButton>
      </div>
      <p className="field-hint">
        Mailed {days} days before each weekend to everyone with a place, and to whoever takes a place later. Empty: no
        arrival e-mail.
      </p>
      <FormMessage state={state} />
    </form>
  );
}
