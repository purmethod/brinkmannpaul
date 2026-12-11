import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { houseTime, nextCall } from "@/lib/db/rules";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = {
  title: "Apply as an instructor",
  description:
    "Teach where the Wim Hof Method was born. The house fills the weekend with participants; you lead it. Apply with your name and e-mail.",
};

const steps = (callAt: string | null) => [
  {
    n: "1",
    title: "Apply",
    text: "Your name, your e-mail, and what you are: a certified Wim Hof Method instructor, a yoga teacher, or both.",
  },
  {
    n: "2",
    title: "We confirm you",
    text: `We meet every new instructor in a short group video call, ${callAt ? `next on ${houseTime(callAt)} (Polish time)` : "once a month"}. With an invitation code from an instructor of the house, you are in at once.`,
  },
  {
    n: "3",
    title: "Lead a full weekend",
    text: "Participants apply and pay for a weekend. When 17 have, every instructor of the house gets an e-mail. The first to take it on leads it.",
  },
];

export default async function ApplyPage() {
  const [viewer, db] = await Promise.all([getViewer(), getDb().catch(() => null)]);
  const call = db ? nextCall(db, new Date().toISOString()) : null;
  return (
    <>
      <section className="bg-ink text-paper">
        <div className="wrap pb-20 pt-32 md:pb-28 md:pt-44">
          <p className="eyebrow rise mb-8 text-paper/55">Apply as an instructor</p>
          <h1 className="headline rise max-w-[16ch]" style={{ ["--rise-delay" as string]: "0.15s" }}>
            Teach where the method was born.
          </h1>
          <p className="lede rise mt-8 max-w-[34ch] text-paper/75" style={{ ["--rise-delay" as string]: "0.3s" }}>
            No more searching for participants. The house fills the weekend; you lead it.
          </p>
          <a href="#apply" className="btn btn-light rise mt-10" style={{ ["--rise-delay" as string]: "0.4s" }}>
            Apply to teach <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>
      <section className="wrap grid gap-14 py-16 md:grid-cols-12 md:gap-10 md:py-24">
        <ol className="hairline md:col-span-5">
          {steps(call?.at ?? null).map((s) => (
            <li key={s.n} className="grid grid-cols-12 gap-4 border-b border-line py-6">
              <span className="col-span-2 font-serif text-[2rem] leading-none text-mute">{s.n}</span>
              <div className="col-span-10">
                <p className="text-[17px]">{s.title}</p>
                <p className="mt-1 text-[15px] leading-[1.6] text-mute">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div id="apply" className="min-w-0 scroll-mt-24 md:col-span-6 md:col-start-7">
          <ApplyForm account={viewer?.email ?? null} defaultName={viewer?.fullName ?? ""} />
        </div>
      </section>
    </>
  );
}
