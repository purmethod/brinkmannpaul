import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default async function ThanksPage({ searchParams }: PageProps<"/build/thanks">) {
  const { for: kind } = await searchParams;
  const place = kind === "plaque";

  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pb-24 pt-36">
      <p className="eyebrow rise mb-8 text-mute">{place ? "A place on the house" : "Support the build"}</p>
      <h1 className="display rise max-w-[11ch]" style={{ ["--rise-delay" as string]: "0.15s" }}>
        {place ? "Your place is yours." : "Thank you."}
      </h1>
      <p className="lede rise mt-10 max-w-[30ch] text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>
        {place
          ? "The payment is through. Your confirmation comes by e-mail. We read your text, and write to you when your plaque is on the house."
          : "Your support goes into building the house. A confirmation comes by e-mail."}
      </p>
      <div className="rise mt-14 flex flex-wrap gap-x-10 gap-y-4" style={{ ["--rise-delay" as string]: "0.45s" }}>
        <Link href="/build" className="arrow-link text-[15px]">
          Back to Help build <span aria-hidden="true">→</span>
        </Link>
        <Link href="/house" className="arrow-link text-[15px]">
          See the house <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
