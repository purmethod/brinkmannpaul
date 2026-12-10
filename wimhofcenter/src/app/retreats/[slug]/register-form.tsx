"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { signUpForWeekend } from "./actions";

/**
 * Sign up for a weekend, free. Signed in, the e-mail is fixed; otherwise e-mail and a password are
 * asked for, the account is made with the sign-up and the place is saved straight away.
 */
export function RegisterForm({
  thursday,
  email,
  defaultName,
  defaultPhone,
  full,
  places,
  contraindications,
  returnTo,
}: {
  returnTo: string;
  thursday: string;
  email: string | null;
  defaultName: string;
  defaultPhone: string;
  full: boolean;
  places: number;
  contraindications: string[];
}) {
  const [state, action] = useActionState<FormState, FormData>(signUpForWeekend, null);

  if (state?.ok) {
    const waitlisted = state.message?.startsWith("waitlisted");
    const already = state.message === "already";
    const position = state.message?.split(":")[1];
    return (
      <div role="status" aria-live="polite">
        <p className="title">
          {already ? "You are already signed up." : waitlisted ? "You are on the waitlist." : "Your place is saved."}
        </p>
        <p className="mt-4 text-mute">
          {waitlisted
            ? `Number ${position} on the waitlist. If a place frees up, it moves to you by itself, and we write to you.`
            : `Nothing to pay now. When all ${places} places are taken and an instructor takes the weekend on, we write to you with the price and the link to pay.`}
        </p>
        <Link href="/me" className="btn btn-ink btn-sm mt-8">Your weekends</Link>
      </div>
    );
  }

  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;

  return (
    <form action={action} className="flex flex-col gap-7">
      <input type="hidden" name="thursday" value={thursday} />
      <label className="field">
        <span className="field-label">Full name</span>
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
          <input className="input" name="email" type="email" autoComplete="username" inputMode="email" required maxLength={200} defaultValue={v("email")} />
        </label>
      )}
      {email ? null : (
        <label className="field">
          <span className="field-label">Choose a password</span>
          <input className="input" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
          <span className="field-hint">At least 8 characters. With it you see and manage your sign-up.</span>
        </label>
      )}
      <label className="field">
        <span className="field-label">Phone</span>
        <input className="input" name="phone" type="tel" autoComplete="tel" inputMode="tel" required defaultValue={v("phone", defaultPhone)} placeholder="+31 6 …" />
      </label>

      <label className="check">
        <input type="checkbox" name="health" required />
        <span>
          I confirm that none of these apply to me, or that a doctor has cleared me for breathing exercises and cold exposure:{" "}
          <span className="text-mute">{contraindications.join(", ")}.</span>
        </span>
      </label>
      <label className="check">
        <input type="checkbox" name="waiver" required />
        <span>
          I have read and accept the{" "}
          <Link href="/waiver" target="_blank" className="link">liability waiver</Link>.
        </span>
      </label>

      <FormMessage state={state} />
      {state?.fields?.known ? (
        <p className="text-[15px]">
          <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="link">Sign in</Link>, then sign up with one click.
        </p>
      ) : null}
      <div>
        <SubmitButton pendingLabel="Saving your place…">{full ? "Join the waitlist" : "Sign up free"}</SubmitButton>
      </div>
      {!email ? (
        <p className="text-[13px] text-mute">
          Your account is made with the sign-up. Been here before?{" "}
          <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="link">Sign in</Link>
        </p>
      ) : null}
    </form>
  );
}
