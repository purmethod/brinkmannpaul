import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer, homeFor, safeNext } from "@/lib/auth";
import { mailConfigured } from "@/lib/outbox";
import { LinkForm } from "./link-form";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : undefined);
  const viewer = await getViewer();
  if (viewer) redirect(next === "/account" ? homeFor(viewer) : next);

  return (
    <section className="wrap grid min-h-[80svh] content-center gap-14 pb-24 pt-36 md:grid-cols-12 md:pt-48">
      <div className="md:col-span-6">
        <p className="eyebrow rise mb-8 text-mute">Account</p>
        <h1 className="headline rise" style={{ ["--rise-delay" as string]: "0.15s" }}>Sign in</h1>
        <p className="rise mt-8 max-w-[36ch] text-[18px] text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>
          Your account comes with your first application.{" "}
          {mailConfigured() ? "No password? We e-mail you a link." : "On the device you applied on you are signed in already: set a password there, and you sign in here too."}
        </p>
        {params.link === "old" ? (
          <p className="notice mt-8 max-w-[40ch]" role="alert">
            That link has run out.{" "}
            {mailConfigured() ? (
              "Ask for a new one here."
            ) : (
              <>
                <Link className="link" href="/contact">Write to us</Link>: the house sends you a new one.
              </>
            )}
          </p>
        ) : params.link === "busy" ? (
          <p className="notice mt-8 max-w-[40ch]" role="alert">The house did not answer just now. Your link is still good: open it again in a minute.</p>
        ) : null}
      </div>
      <div className="rise md:col-span-5 md:col-start-8" style={{ ["--rise-delay" as string]: "0.4s" }}>
        <LinkForm />
        <details className="mt-12">
          <summary className="link cursor-pointer text-[15px]">Sign in with a password</summary>
          <div className="mt-6">
            <LoginForm next={next} />
          </div>
        </details>
        <div className="mt-10 flex flex-col gap-2 text-[15px] text-mute">
          <p>
            No account yet? <Link className="link" href="/retreats">Apply for a retreat</Link> or{" "}
            <Link className="link" href="/apply">apply as an instructor</Link>.
          </p>
          {mailConfigured() ? (
            <p>Forgot your password? Ask for a link above: with it you set a new one.</p>
          ) : (
            <p>
              Forgot your password? <Link className="link" href="/contact">Write to us</Link>: the house sends you a link to sign in.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
