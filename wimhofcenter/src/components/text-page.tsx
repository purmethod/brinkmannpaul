import type { ReactNode } from "react";
import { fit } from "./fit";

export function TextPage({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="wrap grid gap-12 pb-28 pt-36 md:grid-cols-12 md:pt-48">
      <div className="room min-w-0 md:col-span-4">
        <p className="eyebrow mb-8 text-mute">{eyebrow}</p>
        <h1 className="headline fit" style={fit(title)}>
          {title}
        </h1>
      </div>
      <div className="max-w-[62ch] space-y-6 text-[17px] leading-[1.7] md:col-span-7 md:col-start-6 [&_h2]:title [&_h2]:pt-8">
        {children}
      </div>
    </section>
  );
}
