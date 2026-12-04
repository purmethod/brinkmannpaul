import { addDays, todayIso } from "@/lib/format";
import { getBeds } from "@/lib/queries";
import { RetreatForm } from "../../retreat-form";

export default async function NewRetreatPage({ searchParams }: PageProps<"/dashboard/retreats/new">) {
  const params = await searchParams;
  const tomorrow = addDays(todayIso(), 1);
  const start = typeof params.start === "string" && params.start > todayIso() ? params.start : "";
  const days = Math.min(Math.max(Number(params.days) || 3, 1), 14);
  const beds = await getBeds();
  return (
    <div className="max-w-4xl">
      <h1 className="headline mb-4">New retreat</h1>
      <p className="mb-14 max-w-[52ch] text-mute">
        The days you choose are held for you in the house while the house reviews your retreat. Once approved, it is public.
      </p>
      <RetreatForm
        minDate={tomorrow}
        beds={beds}
        initial={{ title: "", starts_on: start, duration_days: days, capacity: Math.min(12, beds), price_cents: 0, summary: "", description: "", program: "" }}
      />
    </div>
  );
}
