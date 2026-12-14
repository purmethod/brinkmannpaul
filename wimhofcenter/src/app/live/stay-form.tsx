"use client";

import { useActionState, useState } from "react";
import { EmailInput, FormMessage, Honeypot, SubmitButton, type FormState } from "@/components/form-bits";
import { stayEnd } from "@/lib/stay-days";
import { bookStay } from "./actions";

export type StayWords = {
  name: string;
  email: string;
  arrival: string;
  departure: string;
  range: string;
  submit: string;
  submitting: string;
  note: string | null;
  thanks: string;
  thanksText: string;
};

/**
 * Name, e-mail, from when to when: the day of arrival, and the day of leaving, whole months later
 * (the bed is free again that day). The line under it says both and the price; the button goes to
 * Stripe (or, while payments are off, to the house).
 */
export function StayForm({
  email,
  defaultName,
  first,
  last,
  start,
  months,
  dateTag,
  words,
}: {
  email: string | null;
  defaultName: string;
  first: string;
  last: string;
  start: string;
  months: { value: number; label: string; total: string }[];
  dateTag: string;
  words: StayWords;
}) {
  const [state, action] = useActionState<FormState, FormData>(bookStay, null);
  const [from, setFrom] = useState(state?.fields?.starts_on || start);
  const [count, setCount] = useState(Number(state?.fields?.months) || 1);
  if (state?.ok) {
    return (
      <div className="notice" role="status">
        <p className="text-[1.5rem] font-bold leading-tight">{words.thanks}</p>
        <p className="mt-3 text-mute">{words.thanksText}</p>
      </div>
    );
  }
  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;
  const day = new Intl.DateTimeFormat(dateTag, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const shown = (d: string) => day.format(new Date(`${d}T00:00:00Z`));
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(from) && from >= first && from <= last;
  const total = months.find((m) => m.value === count)?.total ?? "";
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
      <div className="grid gap-7 sm:grid-cols-2">
        <label className="field min-w-0">
          <span className="field-label">{words.arrival}</span>
          <input className="input" type="date" name="starts_on" required min={first} max={last} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="field min-w-0">
          <span className="field-label">{words.departure}</span>
          <select className="input" name="months" required value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {months.map((m) => (
              <option key={m.value} value={m.value} suppressHydrationWarning>
                {valid ? `${shown(stayEnd(from, m.value))} (${m.label})` : m.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-[18px] font-bold leading-snug" aria-live="polite" data-stay-summary="" suppressHydrationWarning>
        {valid ? `${words.range.replace("{from}", shown(from)).replace("{to}", shown(stayEnd(from, count)))} · ${total}` : total}
      </p>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={words.submitting}>{words.submit}</SubmitButton>
        {words.note ? <p className="mt-4 text-[14px] text-mute">{words.note}</p> : null}
      </div>
    </form>
  );
}
