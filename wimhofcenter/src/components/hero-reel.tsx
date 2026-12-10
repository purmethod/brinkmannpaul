"use client";

import { useEffect, useRef, useState } from "react";

export type HeroClip = { src: string; poster?: string | null };

/**
 * Short clips, one after the other, a cut every `seconds`: the mountain, the drum, the ice.
 * Muted, inline, behind the hero. With reduced motion the first clip's still frame stays.
 */
export function HeroReel({ clips, seconds = 1.8 }: { clips: HeroClip[]; seconds?: number }) {
  const [at, setAt] = useState(0);
  const [still, setStill] = useState(false);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (still || clips.length < 2) return;
    const timer = window.setInterval(() => setAt((n) => (n + 1) % clips.length), seconds * 1000);
    return () => window.clearInterval(timer);
  }, [still, clips.length, seconds]);

  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === at && !still) {
        v.currentTime = 0;
        void v.play().catch(() => undefined);
      } else {
        v.pause();
      }
    });
  }, [at, still]);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-ink">
      {clips.map((clip, i) => (
        <video
          key={clip.src}
          ref={(el) => {
            videos.current[i] = el;
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-out ${i === at ? "opacity-75" : "opacity-0"}`}
          src={clip.src}
          poster={clip.poster ?? undefined}
          muted
          loop
          playsInline
          autoPlay={i === 0 && !still}
          preload={i <= 1 ? "auto" : "metadata"}
        />
      ))}
    </div>
  );
}
