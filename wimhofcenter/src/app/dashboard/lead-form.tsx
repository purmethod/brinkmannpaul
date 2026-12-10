"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { leadWeekend } from "./actions";

/** The price per participant, and the weekend is yours to lead. */
export function LeadForm({ retreatId, label }: { retreatId: string; label: string }) {
  const [state, action] = useActionState<FormState, FormData>(leadWeekend, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="retreat_id" value={retreatId} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="field w-40">
          <span className="field-label">Price per participant</span>
          <span className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-mute">€</span>
            <input
              className="input pl-5"
              name="price"
              inputMode="decimal"
              required
              placeholder="450"
              defaultValue={state?.fields?.price ?? ""}
              aria-label={`Price per participant for ${label}, in euros`}
            />
          </span>
        </label>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Taking it on…">Lead this weekend</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
