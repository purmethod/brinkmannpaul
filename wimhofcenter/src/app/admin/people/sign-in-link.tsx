"use client";

import { useActionState } from "react";
import { SubmitButton, type FormState } from "@/components/form-bits";
import { makeSignInLink } from "../actions";

/** A link that signs this person in for 7 days, ready to send from the admin's own mail. */
export function SignInLink({ id, name, email }: { id: string; name: string | null; email: string }) {
  const [state, action] = useActionState<FormState, FormData>(makeSignInLink, null);
  if (state?.ok && state.message) {
    const first = (name ?? "").split(" ")[0];
    const body = `${first ? `${first},` : "Hello,"}\n\nhere is your link to the Wim Hof Center. It signs you in and works for 7 days:\n\n${state.message}\n\nThere you can set a password, to sign in on any device.\n\nWim Hof Center`;
    const href = `mailto:${email}?subject=${encodeURIComponent("Your sign-in link · Wim Hof Center")}&body=${encodeURIComponent(body)}`;
    return (
      <div className="text-[14px]" role="status">
        <a className="btn btn-ink btn-sm" href={href}>Send the link ↗</a>
        <span className="meta mt-2 block select-all break-all text-[12px] text-mute">{state.message}</span>
      </div>
    );
  }
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="link text-[14px]" pendingLabel="One moment…">Sign-in link</SubmitButton>
      {state?.error ? <p className="field-error">{state.error}</p> : null}
    </form>
  );
}
