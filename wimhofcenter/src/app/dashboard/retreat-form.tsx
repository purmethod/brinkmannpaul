"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { saveRetreat } from "./actions";

export type RetreatValues = {
  id?: string;
  title: string;
  starts_on: string;
  duration_days: number;
  capacity: number;
  price_cents: number;
  summary: string | null;
  description: string;
  program: string | null;
  status?: string;
};

export function RetreatForm({ initial, minDate, beds }: { initial: RetreatValues; minDate: string; beds: number }) {
  const [state, action] = useActionState<FormState, FormData>(saveRetreat, null);
  const locked = initial.status === "approved";
  const v = (k: string, fallback: string | number | null | undefined) => state?.fields?.[k] ?? (fallback == null ? "" : String(fallback));

  return (
    <form action={action} className="grid gap-x-10 gap-y-9 md:grid-cols-6" encType="multipart/form-data">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      {locked ? <input type="hidden" name="locked" value="1" /> : null}

      <label className="field md:col-span-6">
        <span className="field-label">Title</span>
        <input className="input !text-[24px] font-serif" name="title" required minLength={3} maxLength={120} defaultValue={v("title", initial.title)} />
      </label>

      {locked ? (
        <p className="notice md:col-span-6">
          This retreat is public. Dates, places and price are changed by the house. Write to the house if something must change.
        </p>
      ) : null}

      <label className="field md:col-span-2">
        <span className="field-label">Start date</span>
        <input className="input" type="date" name="starts_on" min={minDate} required disabled={locked} defaultValue={v("starts_on", initial.starts_on)} />
      </label>
      <label className="field md:col-span-1">
        <span className="field-label">Days</span>
        <input className="input" type="number" inputMode="numeric" name="duration_days" min={1} max={14} required disabled={locked} defaultValue={v("duration_days", initial.duration_days)} />
      </label>
      <label className="field md:col-span-1">
        <span className="field-label">Max. participants</span>
        <input className="input" type="number" inputMode="numeric" name="capacity" min={1} max={beds} required disabled={locked} defaultValue={v("capacity", initial.capacity)} />
        <span className="field-hint block">The house sleeps {beds}.</span>
      </label>
      <label className="field md:col-span-2">
        <span className="field-label">Price · EUR per person</span>
        <input className="input" type="number" inputMode="decimal" name="price" min={0} step="0.01" required disabled={locked} defaultValue={v("price", initial.price_cents / 100)} />
      </label>

      <label className="field md:col-span-6">
        <span className="field-label">One line · shown in the list</span>
        <input className="input" name="summary" maxLength={280} defaultValue={v("summary", initial.summary)} placeholder="Three days in the house: breath at dawn, ice at noon." />
      </label>
      <label className="field md:col-span-6">
        <span className="field-label">Description</span>
        <textarea className="input !min-h-[220px]" name="description" required maxLength={5000} defaultValue={v("description", initial.description)} />
      </label>
      <label className="field md:col-span-6">
        <span className="field-label">Programme · one line per item</span>
        <textarea
          className="input !min-h-[180px] font-mono !text-[15px]"
          name="program"
          maxLength={5000}
          defaultValue={v("program", initial.program)}
          placeholder={"Day 1: Arrival, first breath session\nDay 2: Dawn breathing, ice bath, heath walk\nDay 3: Closing circle"}
        />
        <span className="field-hint block">“Day 1: …” sets the label on the left.</span>
      </label>
      <div className="field md:col-span-6">
        <span className="field-label">Image · optional</span>
        <label className="file">
          <span className="btn btn-line btn-sm pointer-events-none">Choose image</span>
          <span className="text-[15px] text-mute">JPG, PNG or WebP, up to 4 MB</span>
          <input className="sr-only" type="file" name="cover" accept="image/jpeg,image/png,image/webp,image/avif" />
        </label>
      </div>

      <div className="flex flex-col gap-4 md:col-span-6">
        <FormMessage state={state} />
        <div className="flex flex-wrap gap-3">
          {locked ? (
            <SubmitButton name="intent" value="save" pendingLabel="Saving…">Save changes</SubmitButton>
          ) : (
            <>
              <SubmitButton name="intent" value="submit" pendingLabel="Sending…">Submit for review</SubmitButton>
              <SubmitButton name="intent" value="draft" className="btn btn-line" pendingLabel="Saving…">Save draft</SubmitButton>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
