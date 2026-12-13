"use client";

import { useState } from "react";
import { useWords } from "@/i18n/words";

/** Copies an invitation: the link to /apply with its code. */
export function CopyCode({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const words = useWords();
  return (
    <button
      type="button"
      className="link text-[14px]"
      onClick={async () => {
        await navigator.clipboard?.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? words.copied : words.copyLink}
    </button>
  );
}
