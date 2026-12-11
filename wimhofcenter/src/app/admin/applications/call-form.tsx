"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { inviteToCall, setCall } from "../actions";

/** Date, time and link of the next group video call. */
export function CallForm({ at, link }: { at: string; link: string }) {
  const [state, action] = useActionState<FormState, FormData>(setCall, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[14rem_1fr]">
        <label className="field">
          <span className="field-label">Date and time (Polish time)</span>
          <input className="input min-w-0" type="datetime-local" name="at" defaultValue={at} required />
        </label>
        <label className="field">
          <span className="field-label">Link to the call</span>
          <input className="input" type="url" name="link" inputMode="url" placeholder="https://meet.google.com/…" defaultValue={link} required />
        </label>
      </div>
      <div>
        <SubmitButton className="btn btn-line btn-sm" pendingLabel="Saving…">Save the call</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** One click: every applicant who waits gets the invitation. */
export function InviteForm({ count }: { count: number }) {
  const [state, action] = useActionState<FormState, FormData>(async () => inviteToCall(), null);
  return (
    <form action={action} className="flex flex-col gap-3">
      {count ? (
        <div>
          <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Inviting…">
            {count === 1 ? "Invite the 1 applicant who waits" : `Invite the ${count} applicants who wait`}
          </SubmitButton>
        </div>
      ) : state?.ok ? null : (
        <p className="text-[15px] text-mute">Everyone who waits is invited to this call.</p>
      )}
      <FormMessage state={state} />
    </form>
  );
}
