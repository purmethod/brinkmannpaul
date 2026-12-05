import { site } from "@/content/site";

/**
 * The official logo once it is in /public (site.logo); until then the name in type.
 * With `foundation`, the Wim Hof Stiftung stands above it in small spaced capitals, as wide as the name.
 */
export function Logo({ className = "", foundation = false }: { className?: string; foundation?: boolean }) {
  const name = site.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={site.logo} alt={site.name} className="h-7 w-auto" />
  ) : (
    <span className="font-serif text-[22px] leading-none tracking-[-0.01em]">
      Wim Hof <span className="italic">Center</span>
    </span>
  );
  if (!foundation) return <span className={className}>{name}</span>;
  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      <span className="mb-[7px] font-mono text-[9px] uppercase leading-none tracking-[0.227em] opacity-75">
        {site.foundation}
      </span>
      {name}
    </span>
  );
}
