/**
 * "anna@gmial.con" → "anna@gmail.com". With a name and an e-mail as the whole sign-up, a typo in the
 * address means the person never gets their sign-in link: the form offers the likely address, one
 * tap to take it. Only a suggestion, never a block: a real address of its own is left alone.
 */

// the mail providers people sign up with, here and in the countries the guests come from
const KNOWN = new Set([
  "gmail.com", "googlemail.com", "icloud.com", "me.com", "mac.com", "outlook.com", "outlook.de", "hotmail.com",
  "hotmail.de", "hotmail.co.uk", "hotmail.fr", "live.com", "live.de", "msn.com", "yahoo.com", "yahoo.de",
  "yahoo.co.uk", "yahoo.fr", "ymail.com", "aol.com", "aol.de", "proton.me", "protonmail.com", "pm.me", "gmx.de",
  "gmx.net", "gmx.at", "gmx.ch", "gmx.com", "web.de", "t-online.de", "freenet.de", "arcor.de", "posteo.de",
  "mailbox.org", "mail.de", "email.de", "email.com", "mail.com", "wp.pl", "o2.pl", "onet.pl", "op.pl",
  "interia.pl", "gazeta.pl", "tlen.pl", "seznam.cz", "bluewin.ch", "orange.fr", "free.fr", "libero.it",
  "virgilio.it", "ziggo.nl", "kpnmail.nl", "telenet.be", "skynet.be", "yandex.ru", "mail.ru",
]);

// the providers a typo is checked against: long enough that a near miss is a typo, not another address
const TARGETS = [
  "gmail.com", "googlemail.com", "icloud.com", "outlook.com", "hotmail.com", "yahoo.com", "protonmail.com",
  "t-online.de", "freenet.de", "posteo.de", "mailbox.org", "interia.pl", "gazeta.pl", "outlook.de", "hotmail.de",
];

// endings that are no top-level domain at all
const ENDINGS: Record<string, string> = {
  con: "com", cmo: "com", ocm: "com", vom: "com", xom: "com", cpm: "com", comm: "com", coom: "com", cim: "com", clm: "com",
  nte: "net", ner: "net", nett: "net", ent: "net",
  orgg: "org", ogr: "org",
  dee: "de", ed: "de",
  lp: "pl",
};

/** Edits from a to b: insert, delete, change, or swap two neighbours. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** The address the person most likely meant, or null when it looks right. */
export function emailSuggestion(input: string): string | null {
  const value = input.trim();
  const at = value.lastIndexOf("@");
  if (at < 1 || at === value.length - 1) return null;
  const local = value.slice(0, at);
  const typed = value.slice(at + 1).toLowerCase();
  let domain = typed.replace(/\.+$/, "");
  if (!domain) return null;
  if (KNOWN.has(domain)) return domain === typed ? null : `${local}@${domain}`;

  const dot = domain.lastIndexOf(".");
  if (dot > 0 && ENDINGS[domain.slice(dot + 1)]) domain = `${domain.slice(0, dot)}.${ENDINGS[domain.slice(dot + 1)]}`;
  if (!KNOWN.has(domain)) {
    let best: string | null = null;
    let bestDistance = Infinity;
    for (const t of TARGETS) {
      const d = distance(domain, t);
      if (d < bestDistance) [best, bestDistance] = [t, d];
    }
    // one slip for a short name, two for a long one
    if (best && bestDistance > 0 && bestDistance <= (best.length >= 10 ? 2 : 1)) domain = best;
  }
  return domain === typed ? null : `${local}@${domain}`;
}
