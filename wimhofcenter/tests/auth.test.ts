/**
 * Passwords and logins.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasPassword, hashPassword, newPassword, noPassword, passwordProblem, verifyPassword } from "../src/lib/password.ts";
import { sessionToken, tokenUser, verifySession } from "../src/lib/session.ts";

test("a password is kept as a salted hash and checked against it", async () => {
  const a = await hashPassword("ice and breath");
  const b = await hashPassword("ice and breath");
  assert.match(a, /^s1\$[A-Za-z0-9_-]{22}\$[0-9a-f]{64}$/);
  assert.notEqual(a, b); // salted
  assert.equal(await verifyPassword("ice and breath", a), true);
  assert.equal(await verifyPassword("ice and breath ", a), false);
  assert.equal(await verifyPassword("anything", "plain"), false);
  assert.equal(await verifyPassword("anything", null), false);
});

test("password rules and new passwords", () => {
  assert.ok(passwordProblem("short"));
  assert.equal(passwordProblem("long enough"), null);
  assert.match(newPassword(), /^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
});

test("a login holds for its account and password, until it ends", async () => {
  const secret = "s".repeat(64);
  const hash = await hashPassword("ice and breath");
  const now = Date.parse("2027-03-01T10:00:00Z");
  const token = sessionToken(secret, "user-1", hash, now);
  assert.equal(tokenUser(token), "user-1");
  assert.equal(verifySession(secret, token, hash, now), true);
  assert.equal(verifySession(secret, token, hash, now + 31 * 86400_000), false); // ended
  assert.equal(verifySession("t".repeat(64), token, hash, now), false); // other key
  assert.equal(verifySession(secret, token, await hashPassword("new password"), now), false); // new password ends it
  assert.equal(verifySession(secret, token.replace("user-1", "user-2"), hash, now), false); // someone else
  assert.equal(verifySession(secret, "", hash, now), false);
});

test("an account made with name and e-mail has no password anyone can type, until its owner sets one", async () => {
  const none = noPassword();
  assert.equal(hasPassword(none), false);
  assert.notEqual(none, noPassword());
  for (const guess of ["", "none", none, none.slice(5)]) assert.equal(await verifyPassword(guess, none), false);
  assert.equal(hasPassword(await hashPassword("a real one")), true);
  assert.equal(hasPassword(null), false);
});
