"use client";

import Link from "next/link";
import { useEffect } from "react";
import { site } from "@/content/site";

/** Something broke while showing a page: say so plainly, offer to try again. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pt-32">
      <p className="eyebrow mb-8 text-mute">A moment</p>
      <h1 className="headline max-w-[16ch]">This page did not load.</h1>
      <p className="mt-8 max-w-[44ch] text-mute">
        Please try again. If it keeps happening, write to{" "}
        <a className="link" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
      </p>
      <div className="mt-12 flex flex-wrap items-center gap-6">
        <button type="button" className="btn btn-ink" onClick={() => reset()}>Try again</button>
        <Link href="/" className="arrow-link text-[15px]">
          Back to the house <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
