"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { INSCRIPTION_MAX, SUPPORT_AMOUNTS, SUPPORT_DEFAULT } from "@/content/build";
import type { PlaqueSpot } from "@/lib/queries";
import { reservePlace, sendIdea, supportBuild } from "./actions";

const euro = (n: number) => `€${n.toLocaleString("en-IE")}`;

/** A field bots fill and people never see. */
function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Company
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function IdeaForm() {
  const [state, action] = useActionState<FormState, FormData>(sendIdea, null);
  const [idea, setIdea] = useState(state?.fields?.idea ?? "");
  const value = (k: string) => state?.fields?.[k];

  if (state?.ok) {
    return (
      <div role="status" className="py-2">
        <p className="title">Thank you.</p>
        <p className="mt-4 max-w-[34ch] text-mute">Your idea is with us. We read every one, and the good ones find their way into the house.</p>
      </div>
    );
  }

  return (
    <form action={action} className="relative flex flex-col gap-9">
      <Honeypot />
      <label className="field">
        <span className="field-label flex justify-between">
          <span>Your idea</span>
          <span className={idea.length > 2000 ? "text-[#a12a1a]" : ""}>{idea.length}/2000</span>
        </span>
        <textarea className="input" name="idea" required minLength={10} maxLength={2000} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="A ritual, a room, a detail …" />
      </label>
      <div className="grid gap-9 md:grid-cols-2 [&>*]:min-w-0">
        <label className="field">
          <span className="field-label">Name</span>
          <input className="input" name="full_name" autoComplete="name" required defaultValue={value("full_name")} />
        </label>
        <label className="field">
          <span className="field-label">E-mail</span>
          <input className="input" name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={value("email")} />
        </label>
      </div>
      <label className="field">
        <span className="field-label">Link · optional</span>
        <input className="input" name="link" type="url" inputMode="url" placeholder="A sketch, a video, a photo" defaultValue={value("link")} />
      </label>
      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel="Sending…">Send the idea</SubmitButton>
        </div>
      </div>
    </form>
  );
}

export function SupportForm() {
  const [state, action] = useActionState<FormState, FormData>(supportBuild, null);
  const [amount, setAmount] = useState<string>(state?.fields?.amount ?? String(SUPPORT_DEFAULT));
  const [custom, setCustom] = useState<string>(state?.fields?.custom ?? "");
  const shown = amount === "other" ? Number(custom.replace(/[^\d]/g, "")) || 0 : Number(amount);

  return (
    <form action={action} className="flex flex-col gap-8">
      <fieldset className="min-w-0">
        <legend className="field-label">Amount</legend>
        <div className="mt-1 flex flex-wrap gap-2.5">
          {[...SUPPORT_AMOUNTS.map(String), "other"].map((a) => (
            <label key={a} className="chip">
              <input type="radio" name="amount" value={a} checked={amount === a} onChange={() => setAmount(a)} className="sr-only" />
              <span>{a === "other" ? "Other" : euro(Number(a))}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {amount === "other" ? (
        <label className="field max-w-60">
          <span className="field-label">Your amount in euros</span>
          <input className="input" name="custom" inputMode="numeric" pattern="[0-9]*" placeholder="e.g. 75" value={custom} onChange={(e) => setCustom(e.target.value)} autoFocus />
        </label>
      ) : null}
      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel="Opening Stripe…">{shown >= 5 ? `Support with ${euro(shown)}` : "Support the build"} →</SubmitButton>
        </div>
        <p className="text-[13px] leading-relaxed text-mute">
          Paid securely through Stripe: card, Apple Pay, Google Pay and more. Support for the build, not a tax-deductible donation.
        </p>
      </div>
    </form>
  );
}

/** The wooden plaque with the visitor's own words on it. */
function Plaque({ text, spot }: { text: string; spot?: string }) {
  return (
    <figure className="flex flex-col gap-3">
      <div className="plaque" aria-hidden="true">
        <span className="plaque-text">{text || "Your name"}</span>
      </div>
      <figcaption className="meta text-[12px] text-mute">{spot ? `${spot} · ` : ""}a small plaque in wood</figcaption>
    </figure>
  );
}

export function PlaceForm({ spots }: { spots: PlaqueSpot[] }) {
  const [state, action] = useActionState<FormState, FormData>(reservePlace, null);
  const firstOpen = spots.find((s) => s.places_left > 0)?.key ?? "";
  const [spot, setSpot] = useState<string>(state?.fields?.spot ?? firstOpen);
  const [inscription, setInscription] = useState<string>(state?.fields?.inscription ?? "");
  const value = (k: string) => state?.fields?.[k];
  const chosen = spots.find((s) => s.key === spot);
  const price = chosen?.price_cents ?? spots[0]?.price_cents ?? 100000;

  return (
    <form action={action} className="relative flex flex-col gap-12">
      <Honeypot />
      <fieldset className="min-w-0">
        <legend className="field-label mb-4">Where on the house</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {spots.map((s) => {
            const full = s.places_left <= 0;
            return (
              <label key={s.key} className="spot" data-full={full || undefined}>
                <input type="radio" name="spot" value={s.key} checked={spot === s.key} disabled={full} onChange={() => setSpot(s.key)} className="sr-only" />
                <span className="font-serif text-[1.6rem] leading-none">{s.label}</span>
                <span className="mt-3 text-[14px] leading-snug text-mute">{s.description}</span>
                <span className="meta mt-auto pt-6 text-[12px]">{full ? "Complete" : `${s.places_left} of ${s.places} places left`}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid items-start gap-10 md:grid-cols-2 [&>*]:min-w-0">
        <label className="field">
          <span className="field-label flex justify-between">
            <span>The text on your plaque</span>
            <span>{inscription.length}/{INSCRIPTION_MAX}</span>
          </span>
          <input
            className="input uppercase tracking-[0.12em]"
            name="inscription"
            required
            maxLength={INSCRIPTION_MAX}
            autoComplete="off"
            placeholder="Your name, or one line"
            value={inscription}
            onChange={(e) => setInscription(e.target.value)}
          />
          <span className="field-hint block">Your name, your family, your company, or one line that matters to you.</span>
        </label>
        <Plaque text={inscription} spot={chosen?.label} />
      </div>

      <div className="grid gap-9 md:grid-cols-2 [&>*]:min-w-0">
        <label className="field">
          <span className="field-label">Your full name</span>
          <input className="input" name="full_name" autoComplete="name" required defaultValue={value("full_name")} />
        </label>
        <label className="field">
          <span className="field-label">E-mail</span>
          <input className="input" name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={value("email")} />
        </label>
        <label className="field md:col-span-2">
          <span className="field-label">A note for us · optional</span>
          <input className="input" name="note" maxLength={1000} placeholder="A logo, a date, a wish for the wood" defaultValue={value("note")} />
        </label>
      </div>

      <label className="check">
        <input type="checkbox" name="review" required />
        <span>
          I understand that the house reads every text before it is made. If a text cannot go on the house, I get my money back.
        </span>
      </label>

      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel="Opening Stripe…">Secure my place · {euro(price / 100)} →</SubmitButton>
        </div>
        <p className="text-[13px] leading-relaxed text-mute">
          The place is held for you while you pay on Stripe. When the payment is through, it is yours, and you get an e-mail.
        </p>
      </div>
    </form>
  );
}
