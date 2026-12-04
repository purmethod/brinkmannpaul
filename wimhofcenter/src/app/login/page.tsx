import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer, homeFor } from "@/lib/auth";
import { safeNext } from "@/lib/login-link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : undefined);
  const failed = params.error === "link";
  const viewer = await getViewer();
  if (viewer) redirect(next === "/account" ? homeFor(viewer) : next);

  return (
    <section className="wrap grid min-h-[80svh] content-center gap-14 pb-24 pt-36 md:grid-cols-12 md:pt-48">
      <div className="md:col-span-6">
        <p className="eyebrow rise mb-8 text-mute">Account</p>
        <h1 className="headline rise" style={{ ["--rise-delay" as string]: "0.15s" }}>Sign in</h1>
        <p className="rise mt-8 max-w-[34ch] text-[18px] text-mute" style={{ ["--rise-delay" as string]: "0.3s" }}>
          No password. We send you a link, you open it, you are in.
        </p>
      </div>
      <div className="rise md:col-span-5 md:col-start-8" style={{ ["--rise-delay" as string]: "0.4s" }}>
        {failed ? (
          <p className="notice mb-8" role="alert">That link has expired or was already used. Ask for a new one.</p>
        ) : null}
        <LoginForm next={next} />
      </div>
    </section>
  );
}
