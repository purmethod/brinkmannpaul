"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { requireInstructor } from "@/lib/auth";
import { messageOf, transact } from "@/lib/db";
import {
  joinWeekend as joinRule,
  leadWeekend as leadRule,
  leaveWeekend as leaveRule,
  saveProfile as saveProfileRule,
} from "@/lib/db/rules";
import { todayIso } from "@/lib/format";
import { sendOutboxSoon } from "@/lib/outbox";
import { uploadImage } from "@/lib/media";

/** Take a full weekend on: lead it, at this price per participant. */
export async function leadWeekend(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireInstructor();
  const id = String(formData.get("retreat_id") ?? "");
  const raw = String(formData.get("price") ?? "").trim().replace(",", ".");
  const fields = { price: raw };
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(raw)) return { error: "Enter the price per participant in euros, for example 450.", fields };
  const cents = Math.round(Number(raw) * 100);
  let thursday: string;
  try {
    thursday = (await transact((db, now) => leadRule(db, viewer.id, id, cents, todayIso(), now))).starts_on;
  } catch (error) {
    return { error: messageOf(error), fields };
  }
  sendOutboxSoon();
  refresh();
  // the weekend moves to "Your weekends": go there, with a word that it worked
  redirect(`/dashboard?led=${thursday}#mine`);
}

export async function joinWeekend(formData: FormData) {
  const viewer = await requireInstructor();
  const id = String(formData.get("retreat_id") ?? "");
  await transact((db, now) => joinRule(db, viewer.id, id, todayIso(), now)).catch((e) => messageOf(e));
  refresh();
}

export async function leaveWeekend(formData: FormData) {
  const viewer = await requireInstructor();
  const id = String(formData.get("retreat_id") ?? "");
  await transact((db) => leaveRule(db, viewer.id, id, todayIso())).catch((e) => messageOf(e));
  refresh();
}

function refresh() {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/retreats", "layout");
  revalidatePath("/");
}

export async function saveProfile(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireInstructor();
  const f = {
    display_name: String(formData.get("display_name") ?? "").trim(),
    headline: String(formData.get("headline") ?? "").trim(),
    bio: String(formData.get("bio") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
    instagram: String(formData.get("instagram") ?? "").trim().replace(/^@/, ""),
    website: String(formData.get("website") ?? "").trim(),
    video_url: String(formData.get("video_url") ?? "").trim(),
  };
  const photo = await uploadImage(formData.get("photo"), `media/${viewer.id}/portrait`);
  if (photo.error) return { error: photo.error, fields: f };

  try {
    await transact((db, now) =>
      saveProfileRule(
        db,
        viewer.id,
        {
          display_name: f.display_name,
          headline: f.headline || null,
          bio: f.bio || null,
          country: f.country || null,
          instagram: f.instagram || null,
          website: f.website || null,
          video_url: f.video_url || null,
        },
        photo.path ?? null,
        now,
      ),
    );
  } catch (error) {
    return { error: messageOf(error), fields: f };
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/instructors/${viewer.instructor?.slug}`);
  revalidatePath("/instructors");
  revalidatePath("/retreats", "layout");
  return { ok: true, message: "Saved. Your profile is live." };
}
