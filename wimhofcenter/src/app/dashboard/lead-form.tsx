"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { joinWeekend, leadWeekend } from "./actions";

/** One click, and the weekend is yours to lead. */
export function LeadForm({ retreatId, label, words }: { retreatId: string; label: string; words: { lead: string; taking: string } }) {
  const [state, action] = useActionState<FormState, FormData>(leadWeekend, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="retreat_id" value={retreatId} />
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel={words.taking}>
          {words.lead}
          <span className="sr-only">: {label}</span>
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** One click, and you teach in the team of the weekend. */
export function JoinForm({ retreatId, label, words }: { retreatId: string; label: string; words: { join: string; joining: string } }) {
  const [state, action] = useActionState<FormState, FormData>(joinWeekend, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="retreat_id" value={retreatId} />
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel={words.joining}>
          {words.join}
          <span className="sr-only">: {label}</span>
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
