"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { messageOf, transact } from "@/lib/db";
import { cancelRegistration as cancelRule, updateMyDetails as updateDetailsRule } from "@/lib/db/rules";

export async function cancelRegistration(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;
  const id = String(formData.get("registration_id") ?? "");
  try {
    await transact((db, now) => cancelRule(db, id, { id: viewer.id, admin: false }, now));
  } catch (error) {
    messageOf(error);
    return;
  }
  revalidatePath("/me");
  revalidatePath("/retreats");
  revalidatePath("/");
}

export async function updateMyDetails(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;
  const fullName = String(formData.get("full_name") ?? "");
  const phone = String(formData.get("phone") ?? "");
  await transact((db, now) => updateDetailsRule(db, viewer.id, fullName, phone, now)).catch((e) => messageOf(e));
  revalidatePath("/me");
}
