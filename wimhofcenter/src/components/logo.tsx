import { site } from "@/content/site";

/**
 * The house's name in type: the foundation (in the visitor's language) above the Wim Hof Center, both lines the same width.
 * The foundation in its own Garamond capitals, spaced like an engraving; the Center below in the house type. With an official
 * logo in /public (site.logo), that image stands in for the Center's line.
 */
export function Logo({ className = "", foundation }: { className?: string; foundation?: string }) {
  // the last letter's tracking taken back, so the line ends where its R ends
  const line = "block font-serif text-[19px] font-bold uppercase leading-[1.02] tracking-[0.02em] mr-[-0.02em] md:text-[22px]";
  const name = site.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={site.logo} alt={site.name} className="h-6 w-auto md:h-7" />
  ) : (
    <span className={line}>{site.name}</span>
  );
  if (!foundation) return <span className={className}>{name}</span>;
  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      {/* the foundation exactly as wide as the Center below it: its letters spread over that width, evenly, like an engraving */}
      {/* a longer name (Wim Hof Foundation) a touch smaller, so its letters keep the same air between them */}
      <span
        className={`foundation mb-1.5 flex w-full justify-between leading-none md:mb-2 ${foundation.length > 17 ? "text-[10.75px] md:text-[12.2px]" : "text-[11.5px] md:text-[13px]"}`}
        style={{ letterSpacing: 0 }}
        aria-hidden="true"
      >
        {Array.from(foundation).map((ch, i) => (
          <span key={i}>{ch === " " ? "\u00a0" : ch}</span>
        ))}
      </span>
      <span className="sr-only">{foundation} </span>
      {name}
    </span>
  );
}
