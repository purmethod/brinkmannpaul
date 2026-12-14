import { fit } from "@/components/fit";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer, homeFor, safeNext } from "@/lib/auth";
import { getMessages } from "@/i18n/server";
import { rich } from "@/i18n/rich";
import { mailConfigured } from "@/lib/outbox";
import { EnterForm } from "./enter-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.login.title };
}

/** The account's one door (Paul): name and e-mail; the house sees whether you are new or known. */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : undefined);
  const viewer = await getViewer();
  if (viewer) redirect(next === "/account" ? homeFor(viewer) : next);
  const { t } = await getMessages();
  const l = t.login;
  const mail = mailConfigured();
  const write = (
    <Link className="link" href="/contact">
      {l.write}
    </Link>
  );

  return (
    <section className="wrap grid min-h-[80svh] content-center gap-14 pb-24 pt-36 md:grid-cols-12 md:pt-48">
      <div className="room min-w-0 md:col-span-6">
        <p className="eyebrow rise mb-8 text-mute">{l.eyebrow}</p>
        <h1 className="headline fit rise" style={fit(l.title, { ["--rise-delay" as string]: "0.15s" })}>
          {l.title}
        </h1>
        <p className="rise mt-8 max-w-[36ch] text-[18px] text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>
          {l.lede}
        </p>
        {params.link === "old" ? (
          <p className="notice mt-8 max-w-[40ch]" role="alert">
            {l.old} {mail ? l.oldMail : rich(l.oldWrite, { write })}
          </p>
        ) : params.link === "busy" ? (
          <p className="notice mt-8 max-w-[40ch]" role="alert">{l.busy}</p>
        ) : null}
      </div>
      <div className="rise md:col-span-5 md:col-start-8" style={{ ["--rise-delay" as string]: "0.4s" }}>
        <EnterForm
          next={next}
          mail={mail}
          words={{
            name: l.name,
            email: t.form.email,
            placeholder: l.placeholder,
            newsletter: l.newsletter,
            go: l.go,
            welcome: l.welcome,
            password: l.password,
            signIn: l.signIn,
            signingIn: l.signingIn,
            linkInstead: l.linkInstead,
            sent: l.sent,
            known: l.known,
            forgot: l.forgot,
            write: l.write,
            writeUs: l.writeUs,
            other: l.other,
          }}
        />
      </div>
    </section>
  );
}
