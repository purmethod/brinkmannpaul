"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { HouseCalendar, type CalendarDay } from "@/components/house-calendar";
import { blockDays } from "../actions";

export function AdminCalendar({ days, today }: { days: CalendarDay[]; today: string }) {
  const [state, action] = useActionState<FormState, FormData>(blockDays, null);
  return (
    <HouseCalendar days={days} today={today} selectable={(d) => d.day >= today && (d.state === "open" || d.state === "held")}>
      {(sel, clear) =>
        sel ? (
          <form action={async (fd) => { await action(fd); clear(); }} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <input type="hidden" name="start" value={sel.start} />
            <input type="hidden" name="end" value={sel.end} />
            <p className="meta">{sel.start} → {sel.end} · {sel.days} {sel.days === 1 ? "day" : "days"}</p>
            <div className="flex flex-1 flex-wrap items-end gap-3 md:max-w-xl">
              <input className="input !min-h-11 flex-1 !text-[15px]" name="note" placeholder="Reason (optional)" maxLength={200} />
              <SubmitButton className="btn btn-ink btn-sm" pendingLabel="Closing…">Close the house</SubmitButton>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p className="text-[15px] text-mute">Tap a first and a last day to close the house.</p>
            <FormMessage state={state} />
          </div>
        )
      }
    </HouseCalendar>
  );
}
