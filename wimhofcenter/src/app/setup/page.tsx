import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb, hasStore } from "@/lib/db";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Set up the house", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Once: the first admin of the house. Gone as soon as there is one. */
export default async function SetupPage() {
  const db = await getDb();
  if (!hasStore() || !process.env.ADMIN_SETUP_CODE || db.users.some((u) => u.role === "admin")) notFound();

  return (
    <section className="wrap grid min-h-[80svh] content-center gap-14 pb-24 pt-36 md:grid-cols-12 md:pt-48">
      <div className="md:col-span-6">
        <p className="eyebrow mb-8 text-mute">Once</p>
        <h1 className="headline">Set up the house</h1>
        <p className="mt-8 max-w-[36ch] text-[18px] text-mute">
          The first account of the house becomes its admin. Use the setup code from the server&apos;s settings.
        </p>
      </div>
      <div className="md:col-span-5 md:col-start-8">
        <SetupForm />
      </div>
    </section>
  );
}
