"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, Honeypot, SubmitButton, type FormState } from "@/components/form-bits";
import { signUpForWeekend } from "./actions";

/**
 * Apply for a weekend: name and e-mail, nothing more. Signed in, the e-mail is fixed. The health
 * statement and the waiver come with paying.
 */
export function RegisterForm({
  thursday,
  email,
  defaultName,
  full,
  paying,
}: {
  thursday: string;
  email: string | null;
  defaultName: string;
  full: boolean;
  /** can the house take payments yet? until then, the 24 hours do not run */
  paying: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(signUpForWeekend, null);

  if (state?.ok) {
    const waitlisted = state.message?.startsWith("waitlisted");
    const already = state.message === "already";
    const position = state.message?.split(":")[1];
    const signedIn = state.fields?.signed === "1";
    return (
      <div role="status" aria-live="polite">
        <p className="title">
          {already ? "You have already applied." : waitlisted ? "You are on the waitlist." : "Your place is held."}
        </p>
        <p className="mt-4 text-mute">
          {already
            ? "Your weekends are in your account."
            : waitlisted
              ? `Number ${position} on the waitlist. If a place frees up, you get an e-mail and 24 hours to pay.`
              : paying
                ? "We have sent you an e-mail with the link to pay. Pay within 24 hours, and the place is yours. If not, it goes to the next person."
                : "Payment opens soon: you get an e-mail with the link, then 24 hours to pay. Until then the place is yours."}
        </p>
        {signedIn ? (
          <Link href="/me" className="btn btn-ink btn-sm mt-8">{waitlisted || already ? "Your weekends" : "Pay now"}</Link>
        ) : null}
      </div>
    );
  }

  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;

  return (
    <form action={action} className="flex flex-col gap-7">
      <Honeypot />
      <input type="hidden" name="thursday" value={thursday} />
      <label className="field">
        <span className="field-label">Name</span>
        <input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={v("full_name", defaultName)} />
      </label>
      {email ? (
        <div className="field">
          <span className="field-label">E-mail</span>
          <p className="input flex items-center text-mute">{email}</p>
        </div>
      ) : (
        <label className="field">
          <span className="field-label">E-mail</span>
          <input className="input" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} />
        </label>
      )}
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sending…">{full ? "Join the waitlist" : "Apply free"}</SubmitButton>
      </div>
    </form>
  );
}
