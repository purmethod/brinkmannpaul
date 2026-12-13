"use client";

import Link from "next/link";
import { useEffect } from "react";
import { rich } from "@/i18n/rich";
import { useWords } from "@/i18n/words";

/** Something broke while showing a page: say so plainly, offer to try again. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const w = useWords().error;
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pt-32">
      <p className="eyebrow mb-8 text-mute">{w.eyebrow}</p>
      <h1 className="headline max-w-[16ch]">{w.title}</h1>
      <p className="mt-8 max-w-[44ch] text-mute">
        {rich(w.text, { write: <a className="link" href="/contact">{w.write}</a> })}
      </p>
      <div className="mt-12 flex flex-wrap items-center gap-6">
        <button type="button" className="btn btn-ink" onClick={() => reset()}>{w.again}</button>
        <Link href="/" className="arrow-link text-[15px]">
          {w.back} <span aria-hidden="true" className="flip-rtl">→</span>
        </Link>
      </div>
    </section>
  );
}
