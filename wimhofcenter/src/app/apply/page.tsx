import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = {
  title: "Apply as an instructor",
  description: "Not every instructor teaches here. Every instructor here is chosen.",
};

export default async function ApplyPage() {
  const viewer = await getViewer();
  return (
    <>
      <section className="bg-ink text-paper">
        <div className="wrap pb-24 pt-36 md:pb-36 md:pt-48">
          <p className="eyebrow rise mb-8 text-paper/55">Apply as an instructor</p>
          <h1 className="headline rise max-w-[18ch]" style={{ ["--rise-delay" as string]: "0.15s" }}>
            Not every instructor teaches here. <span className="italic text-glacier">Every instructor here is chosen.</span>
          </h1>
          <p className="eyebrow rise mt-14 text-paper/70" style={{ ["--rise-delay" as string]: "0.35s" }}>
            By invitation or Level 2+
          </p>
        </div>
      </section>
      <section className="wrap grid gap-16 py-20 md:grid-cols-12 md:py-32">
        <div className="md:col-span-4">
          <p className="text-[18px] leading-[1.65] text-mute">
            Two parts: who you are, and how you teach. We read every application ourselves. Approved instructors receive
            their own profile, the house calendar to book the house by the day, and three invitations to pass on.
          </p>
        </div>
        <div className="min-w-0 md:col-span-7 md:col-start-6">
          <ApplyForm account={viewer?.email ?? null} />
        </div>
      </section>
    </>
  );
}
