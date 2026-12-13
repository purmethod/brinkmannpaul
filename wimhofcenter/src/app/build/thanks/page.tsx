import type { Metadata } from "next";
import Link from "next/link";
import { recordPaid } from "@/lib/payments";
import { getCheckout } from "@/lib/stripe";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.build.thanksTitle, robots: { index: false } };
}

export default async function ThanksPage({ searchParams }: PageProps<"/build/thanks">) {
  const { for: kind, session_id: sessionId } = await searchParams;
  const place = kind === "plaque";
  const { t } = await getMessages();
  const b = t.build;

  // the payment is recorded here too, asked from Stripe itself: the house does not depend on the webhook
  if (typeof sessionId === "string") {
    try {
      const session = await getCheckout(sessionId);
      if (session) await recordPaid(session);
    } catch (error) {
      console.error("[thanks]", error instanceof Error ? error.message : error);
    }
  }

  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pb-24 pt-36">
      <p className="eyebrow rise mb-8 text-mute">{place ? b.place : b.support}</p>
      <h1 className="display rise max-w-[11ch]" style={{ ["--rise-delay" as string]: "0.15s" }}>
        {place ? b.placeYours : b.thanks}
      </h1>
      <p className="lede rise mt-10 max-w-[30ch] text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>
        {place ? b.placeThanks : b.supportThanks}
      </p>
      <div className="rise mt-14 flex flex-wrap gap-x-10 gap-y-4" style={{ ["--rise-delay" as string]: "0.45s" }}>
        <Link href="/build" className="arrow-link text-[15px]">
          {b.back}{" "}
          <span aria-hidden="true" className="flip-rtl">
            →
          </span>
        </Link>
        <Link href="/house" className="arrow-link text-[15px]">
          {b.seeHouse}{" "}
          <span aria-hidden="true" className="flip-rtl">
            →
          </span>
        </Link>
      </div>
    </section>
  );
}
