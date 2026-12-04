/**
 * An image, or — until Paul sets one — a quiet tonal placeholder with its caption.
 * No stock photography, ever.
 */
export function Picture({
  src,
  alt,
  label,
  className = "",
  priority = false,
  dark = false,
}: {
  src: string | null | undefined;
  alt: string;
  label?: string;
  className?: string;
  priority?: boolean;
  dark?: boolean;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative flex h-full w-full items-end overflow-hidden ${
        dark ? "bg-[#151515] text-white/45" : "bg-mist text-mute"
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-0 ${
          dark
            ? "bg-[radial-gradient(70%_60%_at_70%_20%,rgb(159_195_209/0.16),transparent_70%)]"
            : "bg-[radial-gradient(70%_60%_at_70%_20%,rgb(255_255_255/0.7),transparent_70%),radial-gradient(60%_50%_at_20%_100%,rgb(159_195_209/0.25),transparent_70%)]"
        }`}
      />
      <span className="eyebrow relative p-5">{label ?? alt}</span>
    </div>
  );
}
