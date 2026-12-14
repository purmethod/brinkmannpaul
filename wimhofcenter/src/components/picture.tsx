"use client";

import { useEffect, useRef } from "react";

/**
 * A real image or nothing. Pages place it only when there is one, so no empty frame ever shows.
 * If the file behind a stored path is gone, the image takes its frame (the nearest
 * overflow-hidden box around it) out of the page instead of showing a broken icon.
 * No stock photography, ever.
 */
export function Picture({
  src,
  alt,
  className = "",
  priority = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const ref = useRef<HTMLImageElement>(null);

  // an image that failed before hydration fires no onError, so check once on mount
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) hide(img);
  }, [src]);

  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={(e) => hide(e.currentTarget)}
      className={`photo h-full w-full object-cover ${className}`}
    />
  );
}

function hide(img: HTMLImageElement) {
  (img.closest<HTMLElement>(".overflow-hidden") ?? img).hidden = true;
}
