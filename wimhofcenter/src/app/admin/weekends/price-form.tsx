"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { setPrice } from "../actions";

/** The price of a place, for every weekend ahead. Places already paid keep theirs. */
export function PriceForm({ cents }: { cents: number }) {
  const [state, action] = useActionState<FormState, FormData>(setPrice, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <label className="field w-40">
          <span className="field-label">Price of a place</span>
          <span className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-mute">€</span>
            <input className="input pl-5" name="price" inputMode="decimal" required defaultValue={String(cents / 100)} />
          </span>
        </label>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save</SubmitButton>
      </div>
      <p className="field-hint">Every weekend ahead takes this price. Places already paid keep what they paid.</p>
      <FormMessage state={state} />
    </form>
  );
}
