import type { PayMode } from "@/lib/db/types";

/** What someone whose place is held reads, while there is no deadline yet. */
export function heldText(mode: PayMode): string {
  return mode === "open"
    ? "Pay in your account, and the place is yours. Until you pay, it is held for you."
    : mode === "timed"
      ? "We are sending you the e-mail with the link to pay. From then on you have 24 hours."
      : "Payment opens soon: you get an e-mail with the link, then 24 hours to pay. Until then the place is yours.";
}

/** What someone on the waitlist reads. */
export function waitText(mode: PayMode): string {
  return mode === "timed"
    ? "If a place frees up, you get an e-mail and 24 hours to pay for it."
    : "If a place frees up, you move up: your account shows it.";
}
