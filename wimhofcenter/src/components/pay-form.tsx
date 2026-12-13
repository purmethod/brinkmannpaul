import Link from "next/link";
import { SubmitButton } from "@/components/form-bits";
import { payForWeekend } from "@/app/me/actions";
import { rich } from "@/i18n/rich";
import type { Messages } from "@/i18n";

/**
 * Pay a held place. The first time, the person confirms the health statement and accepts the
 * waiver here: it belongs to taking the place, not to applying.
 */
export function PayForm({ registrationId, confirmed, label, words }: { registrationId: string; confirmed: boolean; label: string; words: Messages["health"] }) {
  const [before, after = ""] = words.statement.split("{list}");
  return (
    <form action={payForWeekend} className="flex flex-col gap-5">
      <input type="hidden" name="registration_id" value={registrationId} />
      {confirmed ? null : (
        <>
          <label className="check text-[14px]">
            <input type="checkbox" name="health" required />
            <span>
              {before}
              <span className="text-mute">{words.conditions.join(", ")}</span>
              {after}
            </span>
          </label>
          <label className="check text-[14px]">
            <input type="checkbox" name="waiver" required />
            <span>
              {rich(words.accept, {
                waiver: (
                  <Link href="/waiver" target="_blank" className="link">
                    {words.waiver}
                  </Link>
                ),
              })}
            </span>
          </label>
        </>
      )}
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel={words.opening}>{label}</SubmitButton>
      </div>
    </form>
  );
}
