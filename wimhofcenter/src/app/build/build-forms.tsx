"use client";

import { useActionState, useState } from "react";
import { FormMessage, Honeypot, SubmitButton, type FormState, EmailInput } from "@/components/form-bits";
import { INSCRIPTION_MAX, SUPPORT_AMOUNTS, SUPPORT_DEFAULT } from "@/content/build";
import type { PlaqueSpot } from "@/lib/queries";
import type { Messages } from "@/i18n";
import { fill } from "@/i18n/fill";
import { moneyIn } from "@/i18n/format";
import type { Locale } from "@/i18n/locales";
import { reservePlace, sendIdea, supportBuild } from "./actions";

type BuildWords = Messages["build"];
type FormWords = Messages["form"];

export function IdeaForm({ words: b, form }: { words: BuildWords; form: FormWords }) {
  const [state, action] = useActionState<FormState, FormData>(sendIdea, null);
  const [idea, setIdea] = useState(state?.fields?.idea ?? "");
  const value = (k: string) => state?.fields?.[k];

  if (state?.ok) {
    return (
      <div role="status" className="py-2">
        <p className="title">{b.thanks}</p>
        <p className="mt-4 max-w-[34ch] text-mute">{b.ideaThanks}</p>
      </div>
    );
  }

  return (
    <form action={action} className="relative flex flex-col gap-9">
      <Honeypot />
      <label className="field">
        <span className="field-label flex justify-between">
          <span>{b.yourIdea}</span>
          <span className={idea.length > 2000 ? "text-[#a12a1a]" : ""}>{idea.length}/2000</span>
        </span>
        <textarea className="input" name="idea" required minLength={10} maxLength={2000} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={b.ideaPlaceholder} />
      </label>
      <div className="grid gap-9 md:grid-cols-2 [&>*]:min-w-0">
        <label className="field">
          <span className="field-label">{form.name}</span>
          <input className="input" name="full_name" autoComplete="name" required defaultValue={value("full_name")} />
        </label>
        <label className="field">
          <span className="field-label">{form.email}</span>
          <EmailInput className="input" name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={value("email")} />
        </label>
      </div>
      <label className="field">
        <span className="field-label">{b.link}</span>
        <input className="input" name="link" type="url" inputMode="url" placeholder={b.linkPlaceholder} defaultValue={value("link")} />
      </label>
      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel={b.sending}>{b.sendIdea}</SubmitButton>
        </div>
      </div>
    </form>
  );
}

export function SupportForm({ words: b, locale }: { words: BuildWords; locale: Locale }) {
  const euro = (n: number) => moneyIn(n * 100, locale);
  const [state, action] = useActionState<FormState, FormData>(supportBuild, null);
  const [amount, setAmount] = useState<string>(state?.fields?.amount ?? String(SUPPORT_DEFAULT));
  const [custom, setCustom] = useState<string>(state?.fields?.custom ?? "");
  const shown = amount === "other" ? Number(custom.replace(/[^\d]/g, "")) || 0 : Number(amount);

  return (
    <form action={action} className="flex flex-col gap-8">
      <fieldset className="min-w-0">
        <legend className="field-label">{b.amount}</legend>
        <div className="mt-1 flex flex-wrap gap-2.5">
          {[...SUPPORT_AMOUNTS.map(String), "other"].map((a) => (
            <label key={a} className="chip">
              <input type="radio" name="amount" value={a} checked={amount === a} onChange={() => setAmount(a)} className="sr-only" />
              <span>{a === "other" ? b.other : euro(Number(a))}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {amount === "other" ? (
        <label className="field max-w-60">
          <span className="field-label">{b.yourAmount}</span>
          <input className="input" name="custom" inputMode="numeric" pattern="[0-9]*" placeholder={b.amountPlaceholder} value={custom} onChange={(e) => setCustom(e.target.value)} autoFocus />
        </label>
      ) : null}
      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel={b.openingStripe}>
            {shown >= 5 ? fill(b.supportWith, { amount: euro(shown) }) : b.support}{" "}
            <span aria-hidden="true" className="flip-rtl">
              →
            </span>
          </SubmitButton>
        </div>
        <p className="text-[13px] leading-relaxed text-mute">{b.stripeNote}</p>
      </div>
    </form>
  );
}

/** The wooden plaque with the visitor's own words on it. */
function Plaque({ text, spot, words: b }: { text: string; spot?: string; words: BuildWords }) {
  return (
    <figure className="flex flex-col gap-3">
      <div className="plaque" aria-hidden="true">
        <span className="plaque-text">{text || b.yourName}</span>
      </div>
      <figcaption className="meta text-[12px] text-mute">{spot ? `${spot} · ` : ""}
        {b.plaque}</figcaption>
    </figure>
  );
}

export function PlaceForm({ spots, words: b, form, locale }: { spots: PlaqueSpot[]; words: BuildWords; form: FormWords; locale: Locale }) {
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
        <legend className="field-label mb-4">{b.where}</legend>
        <div className={`grid gap-3 ${spots.length > 1 ? "sm:grid-cols-3" : "sm:max-w-md"}`}>
          {spots.map((s) => {
            const full = s.places_left <= 0;
            return (
              <label key={s.key} className="spot" data-full={full || undefined}>
                <input type="radio" name="spot" value={s.key} checked={spot === s.key} disabled={full} onChange={() => setSpot(s.key)} className="sr-only" />
                <span className="font-serif text-[1.6rem] leading-none">{s.label}</span>
                <span className="mt-3 text-[14px] leading-snug text-mute">{s.description}</span>
                <span className="meta mt-auto pt-6 text-[12px]">{full ? b.complete : fill(b.placesLeft, { left: String(s.places_left), total: String(s.places) })}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid items-start gap-10 md:grid-cols-2 [&>*]:min-w-0">
        <label className="field">
          <span className="field-label flex justify-between">
            <span>{b.plaqueText}</span>
            <span>{inscription.length}/{INSCRIPTION_MAX}</span>
          </span>
          <input
            className="input uppercase tracking-[0.12em]"
            name="inscription"
            required
            maxLength={INSCRIPTION_MAX}
            autoComplete="off"
            placeholder={b.plaquePlaceholder}
            value={inscription}
            onChange={(e) => setInscription(e.target.value)}
          />
          <span className="field-hint block">{b.plaqueHint}</span>
        </label>
        <Plaque text={inscription} spot={chosen?.label} words={b} />
      </div>

      <div className="grid gap-9 md:grid-cols-2 [&>*]:min-w-0">
        <label className="field">
          <span className="field-label">{b.fullName}</span>
          <input className="input" name="full_name" autoComplete="name" required defaultValue={value("full_name")} />
        </label>
        <label className="field">
          <span className="field-label">{form.email}</span>
          <EmailInput className="input" name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={value("email")} />
        </label>
        <label className="field md:col-span-2">
          <span className="field-label">{b.note}</span>
          <input className="input" name="note" maxLength={1000} placeholder={b.notePlaceholder} defaultValue={value("note")} />
        </label>
      </div>

      <label className="check">
        <input type="checkbox" name="review" required />
        <span>{b.review}</span>
      </label>

      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel={b.openingStripe}>
            {fill(b.secure, { price: moneyIn(price, locale) })}{" "}
            <span aria-hidden="true" className="flip-rtl">
              →
            </span>
          </SubmitButton>
        </div>
        <p className="text-[13px] leading-relaxed text-mute">{b.heldNote}</p>
      </div>
    </form>
  );
}
