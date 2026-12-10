import type { Metadata } from "next";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about a weekend, the house or teaching at the Wim Hof Center: write to us, we answer by e-mail.",
};

export default async function ContactPage() {
  const viewer = await getViewer();
  return (
    <section className="wrap grid gap-14 pb-24 pt-36 md:grid-cols-12 md:pt-48">
      <div className="md:col-span-6">
        <p className="eyebrow rise mb-8 text-mute">Contact</p>
        <h1 className="headline rise" style={{ ["--rise-delay" as string]: "0.15s" }}>Write to the house.</h1>
        <p className="rise mt-8 max-w-[36ch] text-[18px] text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>
          A question about a weekend, the house or teaching here: we answer by e-mail.
        </p>
        <p className="rise mt-6 max-w-[40ch] text-[15px] text-mute" style={{ ["--rise-delay" as string]: "0.4s" }}>
          To take part, <Link href="/retreats" className="link">choose a weekend</Link>; to teach,{" "}
          <Link href="/apply" className="link">apply as an instructor</Link>. Both take a name and an e-mail.
        </p>
      </div>
      <div className="rise md:col-span-5 md:col-start-8" style={{ ["--rise-delay" as string]: "0.45s" }}>
        <ContactForm email={viewer?.email ?? null} defaultName={viewer?.fullName ?? ""} />
      </div>
    </section>
  );
}
