"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { requireInstructor } from "@/lib/auth";
import { messageOf, transact } from "@/lib/db";
import {
  holdDates as holdDatesRule,
  saveProfile as saveProfileRule,
  saveRetreat as saveRetreatRule,
  setRetreatCover,
  withdrawBooking as withdrawBookingRule,
  withdrawRetreat as withdrawRetreatRule,
} from "@/lib/db/rules";
import { formatRange, todayIso } from "@/lib/format";
import { uploadImage } from "@/lib/media";

export async function saveRetreat(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireInstructor();
  const id = String(formData.get("id") ?? "") || null;
  const intent = String(formData.get("intent") ?? "submit") === "draft" ? "draft" : "pending";
  const f = {
    title: String(formData.get("title") ?? "").trim(),
    starts_on: String(formData.get("starts_on") ?? ""),
    duration_days: String(formData.get("duration_days") ?? ""),
    capacity: String(formData.get("capacity") ?? ""),
    price: String(formData.get("price") ?? "").replace(",", "."),
    summary: String(formData.get("summary") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    program: String(formData.get("program") ?? "").trim(),
  };
  const fail = (error: string): FormState => ({ error, fields: f });

  const locked = formData.get("locked") === "1";
  const price = Math.round(Number(f.price) * 100);
  if (!locked && (!Number.isFinite(price) || price < 0)) return fail("Please enter the price in euros.");

  const text = { title: f.title, summary: f.summary || null, description: f.description, program: f.program || null };
  const facts = locked
    ? null
    : { starts_on: f.starts_on, duration_days: Number(f.duration_days), capacity: Number(f.capacity), price_cents: price, currency: "EUR" };

  // the cover first, so a failed upload changes nothing
  const coverBase = `media/${viewer.id}/retreats/${id ?? "new"}`;
  const cover = await uploadImage(formData.get("cover"), coverBase);
  if (cover.error) return fail(cover.error);

  let saved: { id: string; submitted: boolean };
  try {
    saved = await transact((db, now) => {
      const { retreat, submitted } = saveRetreatRule(db, viewer.id, id, text, facts, intent, todayIso(), now);
      if (cover.path) setRetreatCover(db, retreat.id, viewer.id, cover.path, now);
      return { id: retreat.id, submitted };
    });
  } catch (error) {
    return fail(messageOf(error));
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath("/retreats");
  if (!id) redirect(`/dashboard/retreats/${saved.id}?saved=${intent}`);
  return { ok: true, message: intent === "draft" ? "Saved as draft." : saved.submitted ? "Sent to the house for review." : "Saved." };
}

export async function withdrawRetreat(formData: FormData) {
  const viewer = await requireInstructor();
  const id = String(formData.get("id") ?? "");
  await transact((db, now) => withdrawRetreatRule(db, viewer.id, id, now)).catch((e) => messageOf(e));
  revalidatePath("/dashboard", "layout");
  revalidatePath("/retreats");
  redirect("/dashboard");
}

export async function holdDates(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireInstructor();
  const start = String(formData.get("start") ?? "");
  const end = String(formData.get("end") ?? "");
  const note = String(formData.get("note") ?? "");
  try {
    await transact((db, now) => holdDatesRule(db, viewer.id, start, end, note, todayIso(), now));
  } catch (error) {
    return { error: messageOf(error) };
  }
  revalidatePath("/dashboard/calendar");
  revalidatePath("/retreats");
  return { ok: true, message: `The house is booked for you, ${formatRange(start, end)}. Create the retreat for these days when you are ready.` };
}

export async function withdrawBooking(formData: FormData) {
  const viewer = await requireInstructor();
  const id = String(formData.get("id") ?? "");
  await transact((db, now) => withdrawBookingRule(db, viewer.id, id, now)).catch((e) => messageOf(e));
  revalidatePath("/dashboard/calendar");
  revalidatePath("/retreats");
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
  revalidatePath("/retreats");
  return { ok: true, message: "Saved. Your profile is live." };
}
