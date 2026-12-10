"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { setOpenWeekends } from "../actions";

/** Open the weekends in waves: only the next few take applications. Empty means all. */
export function OpenForm({ open }: { open: number | null }) {
  const [state, action] = useActionState<FormState, FormData>(setOpenWeekends, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <label className="field w-40">
          <span className="field-label">Weekends open</span>
          <input className="input" name="open" inputMode="numeric" placeholder="all" defaultValue={open === null ? "" : String(open)} />
        </label>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save</SubmitButton>
      </div>
      <p className="field-hint">
        Empty: every weekend takes applications. A number: only that many weekends ahead do, the ones after show “Opens soon”.
        A weekend with people in it always stays open. Each week the next one opens by itself.
      </p>
      <FormMessage state={state} />
    </form>
  );
}
