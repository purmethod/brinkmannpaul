import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { instructorOf, userById } from "@/lib/db/rules";
import type { InstructorStatus, Role, User } from "@/lib/db/types";
import { SESSION_COOKIE, SESSION_DAYS, sessionToken, tokenUser, verifySession } from "@/lib/session";

export type Viewer = {
  id: string;
  email: string;
  role: Role;
  fullName: string | null;
  phone: string | null;
  instructor: { slug: string; displayName: string; status: InstructorStatus } | null;
};

/** The signed-in person: a valid cookie for an account that still has that password. Cached per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const id = tokenUser(token);
  if (!id) return null;
  const db = await getDb();
  const user = userById(db, id);
  if (!user || !verifySession(db.secret, token, user.password)) return null;
  const instructor = instructorOf(db, user.id);
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName: user.full_name,
    phone: user.phone,
    instructor: instructor ? { slug: instructor.slug, displayName: instructor.display_name, status: instructor.status } : null,
  };
});

/** Signs this account in on this device (server actions and route handlers only). */
export async function startSession(secret: string, user: Pick<User, "id" | "password">) {
  (await cookies()).set(SESSION_COOKIE, sessionToken(secret, user.id, user.password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function requireViewer(next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireInstructor(): Promise<Viewer> {
  const viewer = await requireViewer("/dashboard");
  if (viewer.instructor?.status !== "approved") redirect("/account");
  return viewer;
}

export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer("/admin");
  if (viewer.role !== "admin") redirect("/account");
  return viewer;
}

/** Where a person belongs after signing in. */
export function homeFor(viewer: Pick<Viewer, "role" | "instructor">): string {
  if (viewer.role === "admin") return "/admin";
  if (viewer.instructor?.status === "approved") return "/dashboard";
  return "/me";
}

/** Only same-site paths. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/account";
  return next;
}

/** The caller's address, for throttling only. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}
