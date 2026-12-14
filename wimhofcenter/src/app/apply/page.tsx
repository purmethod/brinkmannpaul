import { fit } from "@/components/fit";
import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { ApplyForm } from "./apply-form";
import type { Messages } from "@/i18n";
import type { Locale } from "@/i18n/locales";
import { getMessages } from "@/i18n/server";
import { fill } from "@/i18n/fill";
import { getPlaces } from "@/lib/queries";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.apply.metaTitle, description: t.apply.metaDescription };
}

// no date and no rhythm here (Paul): each new one is met in person or in a video call
const steps = (a: Messages["apply"], places: number, locale: Locale) => [
  { n: "1", title: a.step1Title, text: a.step1Text },
  { n: "2", title: a.step2Title, text: a.step2Text },
  { n: "3", title: a.step3Title, text: fill(a.step3Text, { places }, locale) },
];

export default async function ApplyPage({ searchParams }: PageProps<"/apply">) {
  const [viewer, { locale, t }, { code }, places] = await Promise.all([getViewer(), getMessages(), searchParams, getPlaces()]);
  // an invitation link from an instructor of the house carries its code
  const invite = typeof code === "string" && /^[A-Za-z0-9-]{4,20}$/.test(code) ? code.toUpperCase() : null;
  const a = t.apply;
  return (
    <>
      <section>
        <div className="wrap room pb-20 pt-32 md:pb-28 md:pt-44">
          <p className="eyebrow rise mb-8 text-sea">{a.eyebrow}</p>
          <h1 className="headline fit rise min-w-min max-w-[16ch]" style={fit(a.title, { ["--rise-delay" as string]: "0.15s" })}>
            {a.title}
          </h1>
          <a href="#apply" className="btn btn-sun rise mt-10" style={{ ["--rise-delay" as string]: "0.4s" }}>
            {a.cta} <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>
      <section className="wrap grid gap-14 py-16 md:grid-cols-12 md:gap-10 md:py-24">
        <ol className="hairline md:col-span-5">
          {steps(a, places, locale).map((s) => (
            <li key={s.n} className="grid grid-cols-12 gap-4 border-b border-line py-6">
              <span className="col-span-2 text-[2rem] font-bold leading-none text-sea">{s.n}</span>
              <div className="col-span-10">
                <p className="text-[17px]">{s.title}</p>
                <p className="mt-1 text-[15px] leading-[1.6] text-mute">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div id="apply" className="min-w-0 scroll-mt-24 md:col-span-6 md:col-start-7">
          <ApplyForm account={viewer?.email ?? null} defaultName={viewer?.fullName ?? ""} invite={invite} t={{ apply: t.apply, form: t.form }} />
        </div>
      </section>
    </>
  );
}
