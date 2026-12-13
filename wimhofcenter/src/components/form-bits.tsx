"use client";

import { useFormStatus } from "react-dom";
import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { HONEYPOT } from "@/lib/honeypot";
import { emailSuggestion } from "@/lib/email-typo";
import { useWords } from "@/i18n/words";

export function SubmitButton({
  children,
  pendingLabel,
  className = "btn btn-ink",
  name,
  value,
}: {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const words = useWords();
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending} name={name} value={value}>
      {pending ? (pendingLabel ?? words.moment) : children}
    </button>
  );
}

export type FormState = { ok?: boolean; error?: string; message?: string; fields?: Record<string, string> } | null;

/** What the server said, in the visitor's language. */
export function FormMessage({ state }: { state: FormState }) {
  const { say } = useWords();
  if (!state?.error && !state?.message) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={state.error ? "field-error" : "field-hint"}>
      {say(state.error ?? state.message ?? "")}
    </p>
  );
}

/**
 * A field bots fill and people never see. The action drops a form that has it filled.
 * Clipped to nothing where it stands (not pushed off the page: on a page read right to left that would widen it).
 */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="sr-only">
      <label>
        Leave this empty
        <input
          name={HONEYPOT}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore=""
          data-lpignore="true"
          data-bwignore=""
          data-form-type="other"
        />
      </label>
    </div>
  );
}

/**
 * An e-mail field that catches a typo ("gmial.con"): it offers the likely address, one tap to take it.
 * Sending is held once for an address that looks mistyped, so the offer is seen even on a phone,
 * where leaving the field and sending are one tap; sent again, the address goes as typed.
 */
export function EmailInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const ref = useRef<HTMLInputElement>(null);
  const held = useRef<string | null>(null);
  const [hint, setHint] = useState<{ address: string; held: boolean } | null>(null);
  const words = useWords();

  useEffect(() => {
    const input = ref.current;
    const form = input?.form;
    if (!input || !form) return;
    const onSubmit = (event: SubmitEvent) => {
      const typed = input.value.trim();
      const address = emailSuggestion(typed);
      if (!address || held.current === typed) return;
      event.preventDefault();
      held.current = typed;
      setHint({ address, held: true });
      input.scrollIntoView({ block: "center" });
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, []);

  return (
    <>
      <input
        {...props}
        ref={ref}
        onBlur={(e) => {
          const address = emailSuggestion(e.currentTarget.value);
          setHint(address ? { address, held: held.current === e.currentTarget.value.trim() } : null);
          props.onBlur?.(e);
        }}
        onInput={(e) => {
          if (hint) setHint(null);
          props.onInput?.(e);
        }}
      />
      <span aria-live="polite" className="block">
        {hint ? (
          <span className="mt-2 block text-[15px] leading-snug">
            {words.didYouMean}{" "}
            <button
              type="button"
              className="link font-medium"
              onClick={() => {
                if (ref.current) ref.current.value = hint.address;
                setHint(null);
              }}
            >
              {hint.address}
            </button>
            ?{hint.held ? <span className="text-mute"> {words.sendAgain}</span> : null}
          </span>
        ) : null}
      </span>
    </>
  );
}
