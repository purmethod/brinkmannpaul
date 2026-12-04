"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { registerForRetreat } from "./actions";

/**
 * Book a place. Signed in, the e-mail is fixed; otherwise it is asked for and the place
 * is held straight away (no sign-in first).
 */
export function RegisterForm({
  retreatId,
  email,
  defaultName,
  defaultPhone,
  full,
  contraindications,
  returnTo,
}: {
  returnTo: string;
  retreatId: string;
  email: string | null;
  defaultName: string;
  defaultPhone: string;
  full: boolean;
  contraindications: string[];
}) {
  const [state, action] = useActionState<FormState, FormData>(registerForRetreat, null);

  if (state?.ok) {
    const sentTo = state.fields?.email ?? email ?? "your e-mail";
    const waitlisted = state.message?.startsWith("waitlisted");
    const already = state.message === "already";
    const position = state.message?.split(":")[1];
    return (
      <div role="status" aria-live="polite">
        <p className="title">
          {already ? "You are already on the list." : waitlisted ? "You are on the waitlist." : "Your place is held."}
        </p>
        <p className="mt-4 text-mute">
          {waitlisted
            ? `Number ${position} on the waitlist. If a place opens, it is yours and we write to you at once.`
            : `A confirmation is on its way to ${sentTo}.`}
        </p>
        {email ? (
          <Link href="/me" className="arrow-link mt-8 text-[15px]">
            Your retreats <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <p className="mt-4 text-[15px] text-mute">The e-mail holds a link to see and manage your booking.</p>
        )}
      </div>
    );
  }

  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;

  return (
    <form action={action} className="flex flex-col gap-7">
      <input type="hidden" name="retreat_id" value={retreatId} />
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
          <input className="input" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} />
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
      <div>
        <SubmitButton pendingLabel="Holding your place…">{full ? "Join the waitlist" : "Book my place"}</SubmitButton>
      </div>
      {!email ? (
        <p className="text-[13px] text-mute">
          No account needed. Been here before?{" "}
          <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="link">Sign in</Link>
        </p>
      ) : null}
    </form>
  );
}
