import Link from "next/link";
import { SubmitButton } from "@/components/form-bits";
import { payForWeekend } from "@/app/me/actions";
import { contraindications } from "@/content/site";

/**
 * Pay a held place. The first time, the person confirms the health statement and accepts the
 * waiver here: it belongs to taking the place, not to applying.
 */
export function PayForm({ registrationId, confirmed, label }: { registrationId: string; confirmed: boolean; label: string }) {
  return (
    <form action={payForWeekend} className="flex flex-col gap-5">
      <input type="hidden" name="registration_id" value={registrationId} />
      {confirmed ? null : (
        <>
          <label className="check text-[14px]">
            <input type="checkbox" name="health" required />
            <span>
              None of these apply to me, or a doctor has cleared me for breathing exercises and cold:{" "}
              <span className="text-mute">{contraindications.join(", ")}.</span>
            </span>
          </label>
          <label className="check text-[14px]">
            <input type="checkbox" name="waiver" required />
            <span>
              I accept the{" "}
              <Link href="/waiver" target="_blank" className="link">liability waiver</Link>.
            </span>
          </label>
        </>
      )}
      <div>
        <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Opening…">{label}</SubmitButton>
      </div>
    </form>
  );
}
