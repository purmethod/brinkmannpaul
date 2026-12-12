import { site } from "@/content/site";

/**
 * The house's name in type: the Wim Hof Stiftung above the Wim Hof Center. The foundation in its own
 * Garamond capitals, spaced like an engraving; the Center below in the house serif. With an official
 * logo in /public (site.logo), that image stands in for the Center's line.
 */
export function Logo({ className = "", foundation = false }: { className?: string; foundation?: boolean }) {
  const line = "block font-serif text-[19px] font-bold uppercase leading-[1.02] tracking-[0.02em] md:text-[22px]";
  const name = site.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={site.logo} alt={site.name} className="h-6 w-auto md:h-7" />
  ) : (
    <span className={line}>{site.name}</span>
  );
  if (!foundation) return <span className={className}>{name}</span>;
  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      <span className="foundation mb-1.5 block text-[11.5px] leading-none md:mb-2 md:text-[13px]">{site.foundation}</span>{" "}
      {name}
    </span>
  );
}
