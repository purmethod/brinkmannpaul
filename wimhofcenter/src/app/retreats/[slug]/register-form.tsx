"use client";

import Link from "next/link";
import type { PayMode } from "@/lib/db/types";
import { useActionState } from "react";
import { FormMessage, Honeypot, SubmitButton, type FormState, EmailInput } from "@/components/form-bits";
import { heldText, waitText } from "@/lib/pay-text";
import { fill } from "@/i18n";
import type { Messages } from "@/i18n/messages/en";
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
  mode,
  instead = null,
  t,
}: {
  thursday: string;
  /** the next weekend with a free place, for someone who would rather not wait */
  instead?: { href: string; label: string } | null;
  email: string | null;
  defaultName: string;
  full: boolean;
  /** how a held place is paid today: not yet, in the account, or within 24 hours */
  mode: PayMode;
  /** the words in the visitor's language, from the server */
  t: Pick<Messages, "form" | "weekend" | "pay">;
}) {
  const [state, action] = useActionState<FormState, FormData>(signUpForWeekend, null);

  if (state?.ok && state.message === "rescued") {
    return (
      <div role="status" aria-live="polite">
        <p className="title">{t.form.rescuedTitle}</p>
        <p className="mt-4 text-mute">{fill(t.form.rescuedText, { email: state.fields?.email ?? "" })}</p>
      </div>
    );
  }

  if (state?.ok) {
    const waitlisted = state.message?.startsWith("waitlisted");
    const already = state.message === "already";
    const position = state.message?.split(":")[1];
    const signedIn = state.fields?.signed === "1";
    return (
      <div role="status" aria-live="polite">
        <p className="title">
          {already ? t.form.already : waitlisted ? t.weekend.onWaitlist : t.weekend.placeHeld}
        </p>
        <p className="mt-4 text-mute">
          {already
            ? t.form.alreadyText
            : waitlisted
              ? `${fill(t.form.waitlistNumber, { n: position ?? "" })} ${waitText(mode, t.pay)}`
              : mode === "timed"
                ? t.form.timedHeld
                : heldText(mode, t.pay)}
        </p>
        {waitlisted && instead ? (
          <Link href={instead.href} className="arrow-link mt-6 text-[15px]">
            {fill(t.weekend.instead, { label: instead.label })} <span aria-hidden="true" className="flip-rtl">→</span>
          </Link>
        ) : null}
        {signedIn ? (
          <Link href="/me" className="btn btn-ink btn-sm mt-8">{waitlisted || already || mode === "soon" ? t.weekend.yourWeekends : t.form.payNow}</Link>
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
        <span className="field-label">{t.form.name}</span>
        <input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={v("full_name", defaultName)} />
      </label>
      {email ? (
        <div className="field">
          <span className="field-label">{t.form.email}</span>
          <p className="input flex items-center text-mute">{email}</p>
        </div>
      ) : (
        <label className="field">
          <span className="field-label">{t.form.email}</span>
          <EmailInput className="input" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} />
        </label>
      )}
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={t.form.sending}>{full ? t.weekend.joinWaitlist : t.weekend.applyFree}</SubmitButton>
      </div>
    </form>
  );
}
