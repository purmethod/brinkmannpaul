"use client";

import Link from "next/link";
import { useActionState, type ChangeEvent } from "react";
import { FormMessage, Honeypot, SubmitButton, EmailInput } from "@/components/form-bits";
import { submitApplication, type ApplyState } from "./actions";
import type { Messages } from "@/i18n/messages/en";

/** Certified or retired, never both: ticking one clears the other. Yoga teacher goes with either. */
const onlyOne = (other: string) => (e: ChangeEvent<HTMLInputElement>) => {
  const box = e.currentTarget.form?.elements.namedItem(other);
  if (e.currentTarget.checked && box instanceof HTMLInputElement) box.checked = false;
};

/**
 * Apply to teach: name, e-mail, Wim Hof Method instructor (certified or retired) or yoga teacher. A link to the
 * profile is optional, folded away. The invitation code shows only to those who came with an
 * invitation link (/apply?code=…): nobody else needs to wonder what it is.
 */

export function ApplyForm({
  account,
  defaultName,
  invite,
  t,
}: {
  account: string | null;
  defaultName: string;
  /** the code of an invitation link, if the visitor came with one */
  invite: string | null;
  /** the words in the visitor's language, from the server */
  t: Pick<Messages, "apply" | "form">;
}) {
  const a = t.apply;
  const [state, action] = useActionState<ApplyState, FormData>(submitApplication, null);

  if (state?.ok && state.rescued) {
    return (
      <div role="status" aria-live="polite" className="notice">
        <p className="text-[1.5rem] font-bold leading-tight">{a.received}</p>
        <p className="mt-3 text-mute">{a.rescuedText}</p>
      </div>
    );
  }

  if (state?.ok) {
    const { outcome, next, signed, mailed } = state;
    return (
      <div role="status" aria-live="polite" className="notice">
        <p className="text-[1.5rem] font-bold leading-tight">
          {outcome === "approved" ? a.welcome : outcome === "member" ? a.member : outcome === "duplicate" ? a.duplicate : a.received}
        </p>
        <p className="mt-3 text-mute">
          {outcome === "approved"
            ? a.approvedText
            : outcome === "member"
              ? a.memberText
              : outcome === "duplicate"
                ? a.duplicateText
                : mailed
                  ? `${next} ${a.mailed}`
                  : next}
        </p>
        <div className="mt-6">
          {outcome === "approved" && signed ? (
            <Link href="/dashboard/profile" className="btn btn-ink btn-sm">{a.yourProfile}</Link>
          ) : outcome === "approved" && mailed ? (
            <p className="text-[15px]">{a.linkInMail}</p>
          ) : outcome === "approved" || outcome === "member" ? (
            <Link href="/login?next=%2Fdashboard" className="btn btn-ink btn-sm">{a.signIn}</Link>
          ) : signed ? (
            <Link href="/me" className="btn btn-line btn-sm">{a.yourAccount}</Link>
          ) : null}
        </div>
      </div>
    );
  }

  const v = (k: string, fallback = "") => state?.fields?.[k] ?? fallback;
  const hasExtra = Boolean(v("profile_url"));
  const code = v("referral_code", invite ?? "");

  return (
    <form action={action} className="flex flex-col gap-7">
      <Honeypot />
      <label className="field">
        <span className="field-label">{t.form.name}</span>
        <input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={v("full_name", defaultName)} />
      </label>
      {account ? (
        <div className="field">
          <span className="field-label">{t.form.email}</span>
          <p className="input flex items-center text-mute">{account}</p>
        </div>
      ) : (
        <label className="field">
          <span className="field-label">{t.form.email}</span>
          <EmailInput className="input" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v("email")} />
        </label>
      )}

      <fieldset className="flex flex-col gap-4">
        <legend className="field-label mb-4">{a.youAre}</legend>
        <label className="check">
          <input type="checkbox" name="whm_certified" defaultChecked={state ? v("whm") === "1" : false} onChange={onlyOne("whm_retired")} />
          <span>{a.whm}</span>
        </label>
        <label className="check">
          <input type="checkbox" name="whm_retired" defaultChecked={state ? v("retired") === "1" : false} onChange={onlyOne("whm_certified")} />
          <span>{a.retired}</span>
        </label>
        <label className="check">
          <input type="checkbox" name="yoga_teacher" defaultChecked={state ? v("yoga") === "1" : false} />
          <span>{a.yoga}</span>
        </label>
      </fieldset>

      {/* optional: the name, @name or a link to the profile, as it comes */}
      <label className="field">
        <span className="field-label">{a.instagram}</span>
        <input
          className="input"
          name="instagram"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={120}
          placeholder="@yourname"
          defaultValue={v("instagram")}
        />
      </label>

      <details className="group" open={hasExtra}>
        <summary className="link tap cursor-pointer text-[15px]">{a.extra}</summary>
        <div className="mt-6 flex flex-col gap-7">
          <label className="field">
            <span className="field-label">{a.profile}</span>
            <input className="input" name="profile_url" type="text" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={300} placeholder="https://" defaultValue={v("profile_url")} />
            <span className="field-hint">{a.profileHint}</span>
          </label>
        </div>
      </details>

      {code ? (
        <label className="field">
          <span className="field-label">{a.code}</span>
          <input className="input uppercase" name="referral_code" autoComplete="off" maxLength={20} defaultValue={code} />
          <span className="field-hint">{a.codeHint}</span>
        </label>
      ) : null}

      <p className="notice text-[15px]">{a.yogaNote}</p>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={t.form.sending}>{a.cta}</SubmitButton>
      </div>
    </form>
  );
}
