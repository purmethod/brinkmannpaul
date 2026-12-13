import { Fragment, type ReactNode } from "react";

/** "No account yet? {retreat} or {apply}." with a link for each name: the sentence keeps its own word order in every language. */
export function rich(text: string, parts: Record<string, ReactNode>): ReactNode {
  return text.split(/\{(\w+)\}/).map((s, i) => (i % 2 ? <Fragment key={i}>{s in parts ? parts[s] : `{${s}}`}</Fragment> : s));
}
