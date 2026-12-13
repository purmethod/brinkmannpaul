"use client";

import { createContext, useContext, type ReactNode } from "react";
import { say, type Said } from "./say";
import { uiEn, type UiWords } from "./ui-en";

/** The words a form needs in the browser: its buttons while busy, the e-mail hint, and what the server said. */
type Words = { ui: UiWords; said?: Said };

const WordsContext = createContext<Words>({ ui: uiEn });

export function WordsProvider({ words, children }: { words: Words; children: ReactNode }) {
  return <WordsContext.Provider value={words}>{children}</WordsContext.Provider>;
}

export function useWords(): UiWords & { say: (text: string) => string } {
  const w = useContext(WordsContext);
  return { ...w.ui, say: (text: string) => say(text, w.said) };
}
