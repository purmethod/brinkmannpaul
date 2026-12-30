"use client";

import { useState } from "react";
import { useWords } from "@/i18n/words";

/** The phone's own share sheet (WhatsApp, Messages, Instagram…); elsewhere the link is copied. */
export function ShareButton({ url, title, text, label }: { url: string; title: string; text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const words = useWords();

  async function share() {
    if (typeof navigator.share === "function") {
      // closing the sheet without sharing is fine
      await navigator.share({ url, title, text }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(words.copyPrompt, url);
    }
  }

  return (
    <>
      <button type="button" onClick={share} className="link tap text-[15px] text-mute">
        {copied ? words.linkCopied : label}
      </button>
      <span role="status" className="sr-only">{copied ? words.linkCopied : ""}</span>
    </>
  );
}
