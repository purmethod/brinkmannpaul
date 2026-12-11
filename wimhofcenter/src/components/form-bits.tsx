"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { HONEYPOT } from "@/lib/honeypot";

export function SubmitButton({
  children,
  pendingLabel = "One moment…",
  className = "btn btn-ink",
  name,
  value,
}: {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending} name={name} value={value}>
      {pending ? pendingLabel : children}
    </button>
  );
}

export type FormState = { ok?: boolean; error?: string; message?: string; fields?: Record<string, string> } | null;

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.error && !state?.message) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={state.error ? "field-error" : "field-hint"}>
      {state.error ?? state.message}
    </p>
  );
}

/** A field bots fill and people never see. The action drops a form that has it filled. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Leave this empty
        <input
          name={HONEYPOT}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore=""
          data-lpignore="true"
          data-bwignore=""
          data-form-type="other"
        />
      </label>
    </div>
  );
}
