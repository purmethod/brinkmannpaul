"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { HouseCalendar, type CalendarDay } from "@/components/house-calendar";
import { holdDates } from "../actions";

export function InstructorCalendar({ days, today }: { days: CalendarDay[]; today: string }) {
  const [state, action] = useActionState<FormState, FormData>(holdDates, null);
  return (
    <HouseCalendar days={days} today={today}>
      {(sel, clear) =>
        sel ? (
          <form action={async (fd) => { await action(fd); clear(); }} className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <input type="hidden" name="start" value={sel.start} />
            <input type="hidden" name="end" value={sel.end} />
            <p className="meta">
              {sel.start} → {sel.end} · {sel.days} {sel.days === 1 ? "day" : "days"}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={`/dashboard/retreats/new?start=${sel.start}&days=${sel.days}`} className="btn btn-ink btn-sm">
                Create retreat
              </Link>
              <SubmitButton className="btn btn-line btn-sm" pendingLabel="Holding…">Hold these days</SubmitButton>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p className="text-[15px] text-mute">Tap a first and a last day.</p>
            <FormMessage state={state} />
          </div>
        )
      }
    </HouseCalendar>
  );
}
