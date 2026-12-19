"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { addAirbnbCalendar, readAirbnbNow } from "../actions";

/** One Airbnb listing: its name, Airbnb's export link, and how many places one booking takes. */
export function AirbnbForm() {
  const [state, action] = useActionState<FormState, FormData>(addAirbnbCalendar, null);
  const f = state?.fields;
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-12 md:items-end">
        <label className="field md:col-span-3">
          <span className="field-label">Listing</span>
          <input className="input" name="label" required maxLength={60} placeholder="Bed in the dormitory" defaultValue={f?.label} />
        </label>
        <label className="field md:col-span-6">
          <span className="field-label">Airbnb&rsquo;s calendar link</span>
          <input className="input" name="url" type="url" required placeholder="https://www.airbnb.com/calendar/ical/….ics?s=…" defaultValue={f?.url} />
        </label>
        <label className="field md:col-span-3">
          <span className="field-label">Places per booking</span>
          <input className="input" name="places" type="number" min={1} max={12} required defaultValue={f?.places ?? "1"} />
        </label>
      </div>
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Reading Airbnb…">Add the listing</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function ReadNow() {
  const [state, action] = useActionState<FormState, FormData>(readAirbnbNow, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Reading…">Read Airbnb now</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** The house's link, to paste into Airbnb. */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input className="input min-w-0 flex-1 font-mono text-[13px]" readOnly value={url} aria-label="The house's calendar for Airbnb" onFocus={(e) => e.currentTarget.select()} />
      <button
        type="button"
        className="btn btn-line btn-sm"
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          });
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
