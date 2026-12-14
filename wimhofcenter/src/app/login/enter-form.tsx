"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EmailInput, FormMessage, Honeypot, SubmitButton, type FormState } from "@/components/form-bits";
import { rich } from "@/i18n/rich";
import { enter } from "./actions";

export type EnterWords = {
  name: string;
  email: string;
  placeholder: string;
  newsletter: string;
  go: string;
  welcome: string;
  password: string;
  signIn: string;
  signingIn: string;
  linkInstead: string;
  sent: string;
  known: string;
  forgot: string;
  write: string;
  writeUs: string;
  other: string;
};

/**
 * One form for everyone: name, e-mail, the newsletter tick. New here: the account opens at once.
 * Known: the password (if the account has one), or the link by e-mail, or a word to the house.
 */
export function EnterForm({ next, mail, words }: { next: string; mail: boolean; words: EnterWords }) {
  const [state, action] = useActionState<FormState, FormData>(enter, null);
  const f = state?.fields ?? {};
  const stage = f.stage ?? "start";
  const error: FormState = state?.error ? { error: state.error } : null;
  const other = (
    <a className="link text-[15px]" href={next === "/account" ? "/login" : `/login?next=${encodeURIComponent(next)}`}>
      {words.other}
    </a>
  );
  const contact = (label: string) => (
    <Link className="link" href="/contact">
      {label}
    </Link>
  );

  if (stage === "sent" || stage === "known") {
    return (
      <div className="flex flex-col gap-8">
        <p className="notice" role="status">
          {stage === "sent" ? words.sent.replace("{email}", f.email ?? "") : rich(words.known, { write: contact(words.writeUs) })}
        </p>
        <FormMessage state={error} />
        <div>{other}</div>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <Honeypot />
      <input type="hidden" name="next" value={next} />
      {stage === "password" ? (
        <>
          <input type="hidden" name="full_name" value={f.full_name ?? ""} />
          {f.newsletter ? <input type="hidden" name="newsletter" value="on" /> : null}
          <p className="text-[17px]" role="status">{words.welcome}</p>
          <label className="field">
            <span className="field-label">{words.email}</span>
            <input className="input" type="email" name="email" autoComplete="username" readOnly value={f.email ?? ""} />
          </label>
          <label className="field">
            <span className="field-label">{words.password}</span>
            <input className="input" type="password" name="password" autoComplete="current-password" required autoFocus />
          </label>
          <FormMessage state={error} />
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <SubmitButton pendingLabel={words.signingIn}>{words.signIn}</SubmitButton>
            {mail ? (
              <SubmitButton className="link text-[15px]" name="via" value="link">
                {words.linkInstead}
              </SubmitButton>
            ) : null}
          </div>
          {mail ? null : <p className="text-[15px] text-mute">{rich(words.forgot, { write: contact(words.write) })}</p>}
          <div>{other}</div>
        </>
      ) : (
        <>
          <label className="field">
            <span className="field-label">{words.name}</span>
            <input className="input" name="full_name" autoComplete="name" maxLength={120} defaultValue={f.full_name ?? ""} />
          </label>
          <label className="field">
            <span className="field-label">{words.email}</span>
            <EmailInput
              className="input"
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              required
              maxLength={200}
              defaultValue={f.email ?? ""}
              placeholder={words.placeholder}
            />
          </label>
          <label className="check">
            <input type="checkbox" name="newsletter" defaultChecked={f.newsletter === "on"} />
            <span>{words.newsletter}</span>
          </label>
          <FormMessage state={error} />
          <div>
            <SubmitButton>{words.go}</SubmitButton>
          </div>
        </>
      )}
    </form>
  );
}
