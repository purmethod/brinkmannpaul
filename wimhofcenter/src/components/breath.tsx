/** One circle. Four seconds in, four seconds out. */
export function Breath({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      <div className="breath relative aspect-square w-full rounded-full border border-glacier/70">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgb(159_195_209/0.28),rgb(159_195_209/0.06)_62%,transparent_72%)]" />
      </div>
    </div>
  );
}
