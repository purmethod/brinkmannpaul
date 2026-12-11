/**
 * The hidden field that only bots fill. Its name and label match nothing a browser's autofill or a
 * password manager knows ("company" did: a saved address card could fill it, and a real person's form
 * would be dropped as a bot's).
 */
export const HONEYPOT = "whc_hp";

/** Did a bot fill the hidden field? */
export const filledByBot = (formData: FormData) => String(formData.get(HONEYPOT) ?? "").trim() !== "";
