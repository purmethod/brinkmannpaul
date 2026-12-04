/** The house in four facts: beds, one group at a time, booked by the day, the place. */
export function HouseFacts({ beds, className = "" }: { beds: number; className?: string }) {
  const facts = [
    { label: "Beds", value: String(beds) },
    { label: "Groups", value: "One at a time" },
    { label: "Booked", value: "By the day" },
    { label: "Where", value: "Śnieżka, Poland" },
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
