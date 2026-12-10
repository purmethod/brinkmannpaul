import { TEAM_SIZE } from "@/lib/db/types";
import { placesFor } from "@/lib/db/rules";

/** The house in four facts: beds, participants, instructors, Thursday to Sunday. */
export function HouseFacts({ beds, className = "" }: { beds: number; className?: string }) {
  const facts = [
    { label: "Beds", value: String(beds) },
    { label: "Participants", value: String(placesFor(beds)) },
    { label: "Instructors", value: String(TEAM_SIZE) },
    { label: "Retreats", value: "Thu – Sun" },
  ];
  return (
    <dl className={`grid grid-cols-2 md:grid-cols-4 ${className}`}>
      {facts.map((f) => (
        <div key={f.label} className="py-6 pr-4">
          <dt className="eyebrow mb-3 text-mute">{f.label}</dt>
          <dd className="font-serif text-[2rem] leading-none">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
