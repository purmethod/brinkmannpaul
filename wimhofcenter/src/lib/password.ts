/**
 * Passwords are kept as a salted scrypt hash: "s1$salt$key". Never the password itself.
 * Plain TypeScript (no Next.js), so the tests use it directly.
 */
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 32;

function scrypt(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password.normalize("NFKC"), salt, KEY_LENGTH, { N: 16384, r: 8, p: 1 }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt);
  return `s1$${salt.toString("base64url")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const [version, salt, key] = (stored ?? "").split("$");
  if (version !== "s1" || !salt || !key) return false;
  const expected = Buffer.from(key, "hex");
  const actual = await scrypt(password, Buffer.from(salt, "base64url"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * An account made with a name and an e-mail alone: no password anyone could type, it signs in by
 * links (and on the device it was made on) until its owner sets one.
 */
export function noPassword(): string {
  return `none$${randomBytes(24).toString("base64url")}`;
}

/** Has the account a password of its own? */
export const hasPassword = (stored: string | null | undefined) => (stored ?? "").startsWith("s1$");

/** The rule for a new password: 8 to 200 characters. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Choose a password of at least 8 characters.";
  if (password.length > 200) return "The password can be 200 characters at most.";
  return null;
}

/** A password the admin passes on after a reset: easy to read out, hard to guess. */
export function newPassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  let out = "";
  for (let i = 0; i < 12; i++) out += alphabet[bytes[i] % alphabet.length];
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8)}`;
}
