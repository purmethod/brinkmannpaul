import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { liveLabels } from "@/content/live";
import { readDbNow } from "@/lib/db";
import { recordPaid } from "@/lib/payments";
import { getCheckout } from "@/lib/stripe";
import { FORMAT_TAG } from "@/i18n/locales";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  return { title: liveLabels.homeTitle[locale], robots: { index: false } };
}

/**
 * Back from Stripe: the payment is recorded here too, asked from Stripe itself (the house does not
 * depend on the webhook), and the guest sees from when to when the spot is theirs.
 */
export default async function StayThanksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { session_id: sessionId } = await searchParams;
  if (typeof sessionId !== "string") redirect("/live");
  let stayId: string | null = null;
  try {
    const session = await getCheckout(sessionId);
    if (session?.metadata?.kind === "stay") {
      stayId = session.metadata.stay_id ?? session.client_reference_id;
      await recordPaid(session);
    }
  } catch (error) {
    console.error("[stay thanks]", error instanceof Error ? error.message : error);
  }
  // read afresh: the layout may have read the data before the payment was recorded above
  const stay = stayId ? (await readDbNow()).stays.find((x) => x.id === stayId && x.stripe_session_id === sessionId) : null;
  if (!stay) redirect("/live");

  const { locale, t } = await getMessages();
  const paid = stay.status === "paid";
  const day = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : FORMAT_TAG[locale], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const shown = (d: string) => day.format(new Date(`${d}T00:00:00Z`));
  const range = liveLabels.range[locale].replace("{from}", shown(stay.starts_on)).replace("{to}", shown(stay.ends_on));

  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pb-24 pt-36">
      <p className="eyebrow rise mb-8 text-mute">{liveLabels.homeTitle[locale]}</p>
      <h1 className="display rise max-w-[14ch]" style={{ ["--rise-delay" as string]: "0.15s" }}>
        {paid ? liveLabels.paidTitle[locale] : liveLabels.waitTitle[locale]}
      </h1>
      <p className="lede rise mt-10 max-w-[30ch]" style={{ ["--rise-delay" as string]: "0.3s" }} data-stay-range="">
        {range}
      </p>
      <p className="rise mt-4 max-w-[40ch] text-[18px] text-mute" style={{ ["--rise-delay" as string]: "0.4s" }}>
        {paid ? liveLabels.paidText[locale] : liveLabels.waitText[locale]}
      </p>
      <div className="rise mt-14" style={{ ["--rise-delay" as string]: "0.5s" }}>
        <Link href="/house" className="arrow-link text-[15px]">
          {t.home.house}{" "}
          <span aria-hidden="true" className="flip-rtl">
            →
          </span>
        </Link>
      </div>
    </section>
  );
}
