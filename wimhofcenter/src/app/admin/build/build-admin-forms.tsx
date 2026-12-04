"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { checkPayments, updatePlaque, updateSpot } from "../actions";

const STATUS_OPTIONS = [
  { value: "paid", label: "Paid · text to review" },
  { value: "approved", label: "Text accepted" },
  { value: "installed", label: "On the house" },
  { value: "cancelled", label: "Cancelled" },
];

export function PlaqueForm({ id, inscription, status }: { id: string; inscription: string; status: string }) {
  const [state, action] = useActionState<FormState, FormData>(updatePlaque, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto_auto] [&>*]:min-w-0">
        <label className="field">
          <span className="field-label">Text</span>
          <input className="input uppercase tracking-[0.08em]" name="inscription" maxLength={60} required defaultValue={inscription} />
        </label>
        <label className="field">
          <span className="field-label">Status</span>
          <select className="input" name="status" defaultValue={status}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function SpotForm({ spotKey, label, places, euros, left }: { spotKey: string; label: string; places: number; euros: number; left: number }) {
  const [state, action] = useActionState<FormState, FormData>(updateSpot, null);
  return (
    <form action={action} className="flex flex-col gap-3 border-b border-line py-6">
      <input type="hidden" name="key" value={spotKey} />
      <div className="grid items-end gap-4 sm:grid-cols-[1fr_7rem_8rem_auto] [&>*]:min-w-0">
        <div>
          <p className="font-serif text-[1.5rem] leading-none">{label}</p>
          <p className="meta mt-2 text-[12px] text-mute">{left} of {places} left</p>
        </div>
        <label className="field">
          <span className="field-label">Places</span>
          <input className="input" type="number" inputMode="numeric" name="places" min={0} max={500} required defaultValue={places} />
        </label>
        <label className="field">
          <span className="field-label">Price €</span>
          <input className="input" type="number" inputMode="numeric" name="price" min={1} max={100000} required defaultValue={euros} />
        </label>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** Asks Stripe for the last week's payments and records any the house has not seen yet. */
export function CheckPayments() {
  const [state, action] = useActionState<FormState, FormData>(checkPayments, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-4">
      <SubmitButton className="btn btn-line btn-sm" pendingLabel="Asking Stripe…">Check payments with Stripe</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
