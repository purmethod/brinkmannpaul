import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/env";
import type { Database } from "@/lib/database.types";

type Role = Database["public"]["Enums"]["app_role"];
type InstructorStatus = Database["public"]["Enums"]["instructor_status"];

export type Viewer = {
  id: string;
  email: string;
  role: Role;
  fullName: string | null;
  phone: string | null;
  instructor: { slug: string; displayName: string; status: InstructorStatus } | null;
};

/** The signed-in person, verified with the auth server. Cached per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!isConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;

  const [{ data: profile }, { data: instructor }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, phone, role").eq("id", id).maybeSingle(),
    supabase.from("instructors").select("slug, display_name, status").eq("id", id).maybeSingle(),
  ]);
  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    role: profile.role,
    fullName: profile.full_name,
    phone: profile.phone,
    instructor: instructor
      ? { slug: instructor.slug, displayName: instructor.display_name, status: instructor.status }
      : null,
  };
});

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
export function homeFor(viewer: Viewer): string {
  if (viewer.role === "admin") return "/admin";
  if (viewer.instructor?.status === "approved") return "/dashboard";
  return "/me";
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
