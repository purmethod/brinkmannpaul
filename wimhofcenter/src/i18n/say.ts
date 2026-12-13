/**
 * What the server said (an error, a note), in the visitor's language: the English sentence is the key.
 * A sentence with a number in it is a pattern ("… {n} characters at most."): the number is kept.
 */
export type Said = Record<string, string>;

const patterns = new WeakMap<Said, { re: RegExp; names: string[]; to: string }[]>();

function patternsOf(said: Said) {
  let list = patterns.get(said);
  if (!list) {
    list = Object.entries(said)
      .filter(([k]) => k.includes("{"))
      .map(([k, to]) => {
        const names: string[] = [];
        const body = k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\w+)\}/g, (_, n: string) => {
          names.push(n);
          return "(.+?)";
        });
        return { re: new RegExp(`^${body}$`), names, to };
      });
    patterns.set(said, list);
  }
  return list;
}

export function say(text: string, said: Said | undefined): string {
  if (!said || !text) return text;
  const own = said[text];
  if (own) return own;
  for (const p of patternsOf(said)) {
    const m = p.re.exec(text);
    if (m) return p.to.replace(/\{(\w+)\}/g, (all, n: string) => (p.names.includes(n) ? m[p.names.indexOf(n) + 1] : all));
  }
  return text;
}
