import "server-only";
import { promises as dns } from "node:dns";

export type MailDns = { domain: string; inbox: boolean; spf: boolean; dmarc: boolean };

let cached: { at: number; value: MailDns } | null = null;
const TEN_MINUTES = 10 * 60_000;

/** Within a few seconds, or not at all: a slow lookup must not hold up the admin page. */
function soon<T>(work: Promise<T>, fallback: T, ms = 2500): Promise<T> {
  return Promise.race([work.catch(() => fallback), new Promise<T>((done) => setTimeout(() => done(fallback), ms))]);
}

/**
 * What the domain of the house's address tells the world about mail: does mail to it arrive (MX),
 * and may the house send from it without landing in spam (SPF, DMARC)? Looked up at most every ten
 * minutes. A lookup that fails counts as missing.
 */
export async function mailDns(address: string): Promise<MailDns> {
  if (cached && Date.now() - cached.at < TEN_MINUTES && cached.value.domain === address.split("@")[1]) return cached.value;
  const domain = address.split("@")[1] ?? "";
  const txt = (name: string) => soon(dns.resolveTxt(name).then((rows) => rows.map((r) => r.join(""))), [] as string[]);
  const [mx, root, dmarc] = await Promise.all([soon(dns.resolveMx(domain), []), txt(domain), txt(`_dmarc.${domain}`)]);
  const value = {
    domain,
    inbox: mx.length > 0,
    spf: root.some((t) => t.toLowerCase().startsWith("v=spf1")),
    dmarc: dmarc.some((t) => t.toLowerCase().startsWith("v=dmarc1")),
  };
  cached = { at: Date.now(), value };
  return value;
}
