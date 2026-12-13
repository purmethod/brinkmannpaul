/** The browser's words in English (see words.tsx): small on purpose, a form carries them to the browser. */
export const uiEn = {
  moment: "One moment…",
  didYouMean: "Did you mean",
  sendAgain: "If yours is right, just send again.",
  copyPrompt: "Copy the link",
  linkCopied: "Link copied",
  copied: "Copied",
  copyLink: "Copy link",
  /** a page that did not load */
  error: {
    eyebrow: "A moment",
    title: "This page did not load.",
    text: "Please try again. If it keeps happening, {write}.",
    write: "write to us",
    again: "Try again",
    back: "Back to the house",
  },
};
export type UiWords = typeof uiEn;
