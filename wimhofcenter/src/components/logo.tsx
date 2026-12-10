import { site } from "@/content/site";

/**
 * The house's name in type: the Wim Hof Stiftung above the Wim Hof Center, both in the same serif,
 * the same size, the same weight. One lockup, read in one glance. With an official logo in /public
 * (site.logo), that image stands in for the Center's line.
 */
export function Logo({ className = "", foundation = false }: { className?: string; foundation?: boolean }) {
  const line = "block font-serif text-[22px] leading-[1.02] tracking-[-0.005em] md:text-[25px]";
  const name = site.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={site.logo} alt={site.name} className="h-6 w-auto md:h-7" />
  ) : (
    <span className={line}>{site.name}</span>
  );
  if (!foundation) return <span className={className}>{name}</span>;
  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      <span className={line}>{site.foundation}</span>{" "}
      {name}
    </span>
  );
}
