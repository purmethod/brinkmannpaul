import { fit } from "@/components/fit";
import type { Metadata } from "next";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { ContactForm } from "./contact-form";
import { getMessages } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.contact.metaTitle, description: t.contact.metaDescription };
}

export default async function ContactPage() {
  const [viewer, { t }] = await Promise.all([getViewer(), getMessages()]);
  const c = t.contact;
  return (
    <section className="wrap grid gap-14 pb-24 pt-36 md:grid-cols-12 md:pt-48">
      <div className="room min-w-0 md:col-span-6">
        <p className="eyebrow rise mb-8 text-mute">{c.eyebrow}</p>
        <h1 className="headline fit rise" style={fit(c.title, { ["--rise-delay" as string]: "0.15s" })}>
          {c.title}
        </h1>
        <p className="rise mt-8 max-w-[36ch] text-[18px] text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>
          {c.lede}
        </p>
        <p className="rise mt-6 max-w-[40ch] text-[15px] text-mute" style={{ ["--rise-delay" as string]: "0.4s" }}>
          {c.hintBefore}<Link href="/retreats" className="link">{c.hintWeekend}</Link>{c.hintMiddle}
          <Link href="/apply" className="link">{c.hintApply}</Link>{c.hintAfter}
        </p>
      </div>
      <div className="rise md:col-span-5 md:col-start-8" style={{ ["--rise-delay" as string]: "0.45s" }}>
        <ContactForm email={viewer?.email ?? null} defaultName={viewer?.fullName ?? ""} t={{ contact: t.contact, form: t.form }} />
      </div>
    </section>
  );
}
