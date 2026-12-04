import { site } from "@/content/site";

/** The official logo once it is in /public (site.logo); until then the name in type. */
export function Logo({ className = "" }: { className?: string }) {
  if (site.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.logo} alt={site.name} className={`h-7 w-auto ${className}`} />;
  }
  return (
    <span className={`font-serif text-[22px] leading-none tracking-[-0.01em] ${className}`}>
      Wim Hof <span className="italic">Center</span>
    </span>
  );
}
