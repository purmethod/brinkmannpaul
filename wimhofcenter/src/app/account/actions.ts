"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer, startSession } from "@/lib/auth";
import { allowRequest, getDb, hasStore, messageOf, transact } from "@/lib/db";
import { normEmail, setPassword, setupAdmin, userById } from "@/lib/db/rules";
import { hasPassword, hashPassword, passwordProblem, verifyPassword } from "@/lib/password";

/**
 * Your own password: the current one, then the new one; an account made with name and e-mail alone
 * sets its first one without. Other devices are signed out.
 */
export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Please sign in again." };
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (!(await allowRequest(`password:${viewer.id}`, 8, 15))) return { error: "Too many attempts. Please wait a few minutes." };

  const user = userById(await getDb(), viewer.id);
  if (!user) return { error: "Please sign in again." };
  const first = !hasPassword(user.password);
  if (!first && !(await verifyPassword(current, user.password))) return { error: "Your current password is not right." };

  const hash = await hashPassword(next);
  try {
    const secret = await transact((db, now) => {
      setPassword(db, viewer.id, hash, now);
      return db.secret;
    });
    await startSession(secret, { id: viewer.id, password: hash });
  } catch (error) {
    return { error: messageOf(error) };
  }
  return {
    ok: true,
    message: first ? "Your password is set: sign in with it on any device." : "Your new password is set. Other devices are signed out.",
  };
}

function sameCode(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The house's first admin, once, with the setup code from the server's settings. */
export async function setupFirstAdmin(_: FormState, formData: FormData): Promise<FormState> {
  const code = String(formData.get("code") ?? "").trim();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = normEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const fields = { full_name: fullName, email };
  const expected = process.env.ADMIN_SETUP_CODE ?? "";

  if (!hasStore() || expected.length < 12) return { error: "Setup is not open on this server.", fields };
  if (!(await allowRequest(`setup:${await clientIp()}`, 5, 15))) return { error: "Too many attempts. Please wait a few minutes.", fields };
  if (!sameCode(code, expected)) return { error: "The setup code is not right.", fields };
  if (fullName.length < 2) return { error: "Please enter your name.", fields };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Please enter a valid e-mail address.", fields };
  const problem = passwordProblem(password);
  if (problem) return { error: problem, fields };

  const hash = await hashPassword(password);
  let session;
  try {
    session = await transact((db, now) => {
      const user = setupAdmin(db, { email, password: hash, full_name: fullName }, now);
      return { secret: db.secret, user: { id: user.id, password: user.password } };
    });
  } catch (error) {
    return { error: messageOf(error), fields };
  }
  await startSession(session.secret, session.user);
  redirect("/admin");
}
