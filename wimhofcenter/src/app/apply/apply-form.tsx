"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, Honeypot, SubmitButton, EmailInput } from "@/components/form-bits";
import { submitApplication, type ApplyState } from "./actions";

/**
 * Apply to teach: name, e-mail, two questions. A link to the profile and an invitation code are
 * optional, folded away for those who have them.
 */
export function ApplyForm({ account, defaultName }: { account: string | null; defaultName: string }) {
  const [state, action] = useActionState<ApplyState, FormData>(submitApplication, null);

  if (state?.ok && state.rescued) {
    return (
      <div role="status" aria-live="polite" className="notice">
        <p className="font-serif text-[1.6rem] leading-tight">Application received.</p>
        <p className="mt-3 text-mute">It is safe with us. Our system is catching its breath, so the e-mail about it comes a little later.</p>
      </div>
    );
  }

  if (state?.ok) {
    const { outcome, next, signed, mailed } = state;
    return (
      <div role="status" aria-live="polite" className="notice">
        <p className="font-serif text-[1.6rem] leading-tight">
          {outcome === "approved"
            ? "Welcome to the house."
            : outcome === "member"
              ? "You already teach here."
              : outcome === "duplicate"
                ? "Your application is already with us."
                : "Application received."}
        </p>
        <p className="mt-3 text-mute">
          {outcome === "approved"
            ? "Your invitation was valid: you teach at the Wim Hof Center now. Add a photo and a few lines about you, and you are on the website."
            : outcome === "member"
              ? "Sign in to your dashboard."
              : outcome === "duplicate"
                ? "We answer it soon, by e-mail."
                : mailed
                  ? `${next} We have sent you an e-mail.`
                  : next}
        </p>
        <div className="mt-6">
          {outcome === "approved" && signed ? (
            <Link href="/dashboard/profile" className="btn btn-ink btn-sm">Your profile</Link>
          ) : outcome === "approved" && mailed ? (
            <p className="text-[15px]">The link to your dashboard is in your e-mail.</p>
          ) : outcome === "approved" || outcome === "member" ? (
            <Link href="/login?next=%2Fdashboard" className="btn btn-ink btn-sm">Sign in</Link>
          ) : signed ? (
            <Link href="/me" className="btn btn-line btn-sm">Your account</Link>
          ) : null}
        </div>
      </div>
    );
  }

  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;
  const hasExtra = Boolean(v("profile_url") || v("referral_code"));

  return (
    <form action={action} className="flex flex-col gap-7">
      <Honeypot />
      <label className="field">
        <span className="field-label">Name</span>
        <input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={v("full_name", defaultName)} />
      </label>
      {account ? (
        <div className="field">
          <span className="field-label">E-mail</span>
          <p className="input flex items-center text-mute">{account}</p>
        </div>
      ) : (
        <label className="field">
          <span className="field-label">E-mail</span>
          <EmailInput className="input" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} />
        </label>
      )}

      <fieldset className="flex flex-col gap-4">
        <legend className="field-label mb-4">You are</legend>
        <label className="check">
          <input type="checkbox" name="whm_certified" defaultChecked={state ? v("whm") === "1" : false} />
          <span>A certified Wim Hof Method instructor</span>
        </label>
        <label className="check">
          <input type="checkbox" name="yoga_teacher" defaultChecked={state ? v("yoga") === "1" : false} />
          <span>A yoga teacher</span>
        </label>
      </fieldset>

      <details className="group" open={hasExtra}>
        <summary className="link cursor-pointer text-[15px]">Add your profile link or an invitation code</summary>
        <div className="mt-6 flex flex-col gap-7">
          <label className="field">
            <span className="field-label">Your profile</span>
            <input className="input" name="profile_url" type="text" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={300} placeholder="https://" defaultValue={v("profile_url")} />
            <span className="field-hint">In the official Wim Hof Method instructor directory, or a page that shows your teaching. We look at it before the call.</span>
          </label>
          <label className="field">
            <span className="field-label">Invitation code</span>
            <input className="input uppercase" name="referral_code" autoComplete="off" maxLength={20} placeholder="WH-XXXX-XXXX" defaultValue={v("referral_code")} />
            <span className="field-hint">From an instructor of the house. With it, you are in at once.</span>
          </label>
        </div>
      </details>

      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sending…">Apply to teach</SubmitButton>
      </div>
    </form>
  );
}
