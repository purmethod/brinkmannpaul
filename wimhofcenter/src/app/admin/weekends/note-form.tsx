"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { setAfterNote, setArrivalNote } from "../actions";

const KINDS = {
  arrival: {
    action: setArrivalNote,
    label: "For arrival",
    placeholder: "The address, how to get there, when to arrive on Thursday, what to bring.",
    hint: (days: number) => `Mailed ${days} days before each weekend to everyone with a place, and to whoever takes a place later. Empty: no arrival e-mail.`,
  },
  after: {
    action: setAfterNote,
    label: "The day after",
    placeholder: "Thank you for coming. How was your weekend? Reply with a few words; with your permission we would like to share them.",
    hint: () => "Mailed the day after each weekend to everyone who had a place. Replies come to the house's mailbox. Empty: no e-mail.",
  },
} as const;

/** One of the admin's notes for the people of a weekend: before it, or the day after. */
export function NoteForm({ kind, note, days, max }: { kind: keyof typeof KINDS; note: string; days: number; max: number }) {
  const k = KINDS[kind];
  const [state, action] = useActionState<FormState, FormData>(k.action, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="field">
        <span className="field-label">{k.label}</span>
        <textarea className="input min-h-48 py-3" name="note" maxLength={max} placeholder={k.placeholder} defaultValue={state?.fields?.note ?? note} />
      </label>
      <div>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save</SubmitButton>
      </div>
      <p className="field-hint">{k.hint(days)}</p>
      <FormMessage state={state} />
    </form>
  );
}
