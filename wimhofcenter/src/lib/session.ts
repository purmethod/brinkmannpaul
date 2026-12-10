/**
 * The login: a signed cookie with the account, its end, and a signature that includes the tail of
 * the password hash. A new password ends every old login. The key lives in the house's own document.
 * Plain TypeScript (no Next.js), so the tests use it directly.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "whc_session";
export const SESSION_DAYS = 30;

function sign(secret: string, userId: string, exp: number, passwordHash: string): string {
  const key = createHmac("sha256", secret).update("wim hof center logins v1").digest();
  return createHmac("sha256", key).update(`${userId}.${exp}.${passwordHash.slice(-24)}`).digest("base64url");
}

export function sessionToken(secret: string, userId: string, passwordHash: string, nowMs = Date.now()): string {
  const exp = Math.floor(nowMs / 1000) + SESSION_DAYS * 86400;
  return `${userId}.${exp}.${sign(secret, userId, exp, passwordHash)}`;
}

/** The account id in the token, before it is checked. */
export function tokenUser(token: string | null | undefined): string | null {
  const [id, exp, sig] = (token ?? "").split(".");
  return id && exp && sig ? id : null;
}

export function verifySession(
  secret: string,
  token: string | null | undefined,
  passwordHash: string | null | undefined,
  nowMs = Date.now(),
): boolean {
  const [id, expText, sig] = (token ?? "").split(".");
  const exp = Number(expText);
  if (!id || !sig || !passwordHash || !Number.isInteger(exp) || exp * 1000 < nowMs) return false;
  const expected = Buffer.from(sign(secret, id, exp, passwordHash));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * A sign-in link for e-mails: the account, its end (7 days) and a signature with its own key. Like a
 * login, a new password ends it. Lets participants in without a password: they apply with name and e-mail.
 */
export const LINK_DAYS = 7;

function signLink(secret: string, userId: string, exp: number, passwordHash: string): string {
  const key = createHmac("sha256", secret).update("wim hof center links v1").digest();
  return createHmac("sha256", key).update(`${userId}.${exp}.${passwordHash.slice(-24)}`).digest("base64url");
}

export function linkToken(secret: string, userId: string, passwordHash: string, nowMs = Date.now()): string {
  const exp = Math.floor(nowMs / 1000) + LINK_DAYS * 86400;
  return `${userId}.${exp}.${signLink(secret, userId, exp, passwordHash)}`;
}

export function verifyLink(secret: string, token: string | null | undefined, passwordHash: string | null | undefined, nowMs = Date.now()): boolean {
  const [id, expText, sig] = (token ?? "").split(".");
  const exp = Number(expText);
  if (!id || !sig || !passwordHash || !Number.isInteger(exp) || exp * 1000 < nowMs) return false;
  const expected = Buffer.from(signLink(secret, id, exp, passwordHash));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
