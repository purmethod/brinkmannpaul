"use client";

import { useActionState } from "react";
import { EmailInput, FormMessage, Honeypot, SubmitButton, type FormState } from "@/components/form-bits";
import { requestSpot } from "./actions";

export type SpotWords = { name: string; email: string; arrival: string; note: string; send: string; sending: string; thanks: string; thanksText: string };

/** Name, e-mail, the month of arrival and a note: the request for a spot reaches the house. */
export function SpotForm({ email, defaultName, months, words }: { email: string | null; defaultName: string; months: { value: string; label: string }[]; words: SpotWords }) {
  const [state, action] = useActionState<FormState, FormData>(requestSpot, null);
  if (state?.ok) {
    return (
      <div className="notice" role="status">
        <p className="text-[1.5rem] font-bold leading-tight">{words.thanks}</p>
        <p className="mt-3 text-mute">{words.thanksText}</p>
      </div>
    );
  }
  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;
  return (
    <form action={action} className="flex flex-col gap-7">
      <Honeypot />
      <label className="field">
        <span className="field-label">{words.name}</span>
        <input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={v("full_name", defaultName)} />
      </label>
      {email ? (
        <div className="field">
          <span className="field-label">{words.email}</span>
          <p className="input flex items-center text-mute">{email}</p>
        </div>
      ) : (
        <label className="field">
          <span className="field-label">{words.email}</span>
          <EmailInput className="input" type="email" name="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} placeholder="you@example.com" />
        </label>
      )}
      <label className="field">
        <span className="field-label">{words.arrival}</span>
        <select className="input" name="month" required defaultValue={v("month", months[0]?.value)}>
          {months.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">{words.note}</span>
        <textarea className="input min-h-32 py-3" name="note" maxLength={2000} defaultValue={v("note")} />
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={words.sending}>{words.send}</SubmitButton>
      </div>
    </form>
  );
}
