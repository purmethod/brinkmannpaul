"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { notifyPromoted } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";

export async function cancelRegistration(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;
  const id = String(formData.get("registration_id") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_registration", { p_registration_id: id });
  if (error) {
    console.error("[cancel]", error.message);
    return;
  }
  await notifyPromoted((data ?? []).map((row) => row.promoted_id).filter(Boolean));
  revalidatePath("/me");
  revalidatePath("/retreats");
  revalidatePath("/");
}

export async function updateMyDetails(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;
  const fullName = String(formData.get("full_name") ?? "").trim().slice(0, 120);
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 40);
  const supabase = await createClient();
  await supabase.from("profiles").update({ full_name: fullName || null, phone: phone || null }).eq("id", viewer.id);
  revalidatePath("/me");
}
