"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { adminEmails, requireInstructor } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { formatRange, todayIso } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { extensionFor, IMAGE_TYPES, MAX_UPLOAD } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";

function friendly(message: string): string {
  if (/no longer free|exclusion|overlap/i.test(message)) return "These dates are no longer free in the house. Choose other days in the calendar.";
  return message.replace(/^.*?: /, "");
}

async function uploadImage(file: FormDataEntryValue | null, folder: string): Promise<{ path?: string; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return {};
  if (!IMAGE_TYPES.includes(file.type)) return { error: "Images can be JPG, PNG, WebP or AVIF." };
  if (file.size > MAX_UPLOAD) return { error: "Images can be 4 MB at most." };
  const supabase = await createClient();
  const path = `${folder}-${Date.now()}.${extensionFor(file.type)}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: "The image could not be uploaded." };
  return { path };
}

export async function saveRetreat(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireInstructor();
  const id = String(formData.get("id") ?? "") || null;
  const intent = String(formData.get("intent") ?? "submit");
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
  const duration = Number(f.duration_days);
  const capacity = Number(f.capacity);
  const price = Math.round(Number(f.price) * 100);

  if (f.title.length < 3) return fail("Please give the retreat a title.");
  if (!locked) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.starts_on) || f.starts_on <= todayIso()) return fail("Choose a start date from tomorrow on.");
    if (!Number.isInteger(duration) || duration < 1 || duration > 14) return fail("A retreat lasts 1 to 14 days.");
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 60) return fail("Places: between 1 and 60.");
    if (!Number.isFinite(price) || price < 0) return fail("Please enter the price in euros.");
  }
  if (f.description.length < 1) return fail("Please describe the retreat.");
  if (f.summary.length > 280) return fail("The short line can be 280 characters at most.");

  const supabase = await createClient();
  const status = intent === "draft" ? "draft" : "pending";
  const text = {
    title: f.title,
    summary: f.summary || null,
    description: f.description,
    program: f.program || null,
  };
  const facts = locked
    ? {}
    : { starts_on: f.starts_on, duration_days: duration, capacity, price_cents: price, currency: "EUR" };

  let retreatId = id;
  let wasSubmitted = false;
  if (id) {
    const { data: current } = await supabase.from("retreats").select("status").eq("id", id).single();
    const nextStatus = current?.status === "approved" ? undefined : status;
    const { error } = await supabase
      .from("retreats")
      .update({ ...text, ...facts, ...(nextStatus ? { status: nextStatus } : {}) })
      .eq("id", id);
    if (error) return fail(friendly(error.message));
    wasSubmitted = nextStatus === "pending" && current?.status !== "pending";
  } else {
    const { data, error } = await supabase
      .from("retreats")
      .insert({ ...text, ...(facts as { starts_on: string; duration_days: number; capacity: number; price_cents: number }), instructor_id: viewer.id, status, slug: "" })
      .select("id")
      .single();
    if (error || !data) return fail(friendly(error?.message ?? "Could not save."));
    retreatId = data.id;
    wasSubmitted = status === "pending";
  }

  const cover = await uploadImage(formData.get("cover"), `${viewer.id}/retreats/${retreatId}`);
  if (cover.error) return { ...fail(cover.error), ok: false };
  if (cover.path) await supabase.from("retreats").update({ cover_path: cover.path }).eq("id", retreatId!);

  if (wasSubmitted) {
    const { data: r } = await supabase.from("retreats").select("title, starts_on, ends_on").eq("id", retreatId!).single();
    if (r) {
      await sendMail({
        to: adminEmails(),
        subject: `Retreat for review · ${r.title}`,
        heading: "A retreat waits for your approval.",
        paragraphs: [`${viewer.instructor?.displayName} submitted ${r.title}, ${formatRange(r.starts_on, r.ends_on)}.`],
        cta: { label: "Review", url: `${siteUrl()}/admin/retreats` },
      });
    }
  }

  revalidatePath("/dashboard", "layout");
  if (!id) redirect(`/dashboard/retreats/${retreatId}?saved=${status}`);
  return { ok: true, message: status === "draft" ? "Saved as draft." : wasSubmitted ? "Sent to the house for review." : "Saved." };
}

export async function withdrawRetreat(formData: FormData) {
  await requireInstructor();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data } = await supabase.from("retreats").select("status").eq("id", id).single();
  if (data?.status === "draft") {
    await supabase.from("retreats").delete().eq("id", id);
  } else {
    await supabase.from("retreats").update({ status: "cancelled" }).eq("id", id);
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}

export async function holdDates(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireInstructor();
  const start = String(formData.get("start") ?? "");
  const end = String(formData.get("end") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || end < start) {
    return { error: "Select the days in the calendar." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("house_bookings")
    .insert({ instructor_id: viewer.id, starts_on: start, ends_on: end, status: "requested", note: note || null });
  if (error) return { error: friendly(error.message) };
  await sendMail({
    to: adminEmails(),
    subject: `House booked · ${viewer.instructor?.displayName} · ${formatRange(start, end)}`,
    heading: "An instructor has booked the house.",
    paragraphs: [`${viewer.instructor?.displayName} has booked the house for ${formatRange(start, end)}. Confirm or decline in the calendar.${note ? ` “${note}”` : ""}`],
    cta: { label: "Open the calendar", url: `${siteUrl()}/admin/calendar` },
  });
  revalidatePath("/dashboard/calendar");
  revalidatePath("/retreats");
  return { ok: true, message: `The house is booked for you, ${formatRange(start, end)}. Create the retreat for these days when you are ready.` };
}

export async function withdrawBooking(formData: FormData) {
  await requireInstructor();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("house_bookings").update({ status: "cancelled" }).eq("id", id);
  if (error) console.error("[booking]", error.message);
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
  if (f.display_name.length < 2) return { error: "Please enter your name.", fields: f };
  if (f.headline.length > 140) return { error: "The line under your name can be 140 characters at most.", fields: f };
  if (f.bio.length > 2000) return { error: "Your story can be 2000 characters at most.", fields: f };
  for (const url of [f.website, f.video_url]) {
    if (url && !/^https?:\/\//.test(url)) return { error: "Links start with https://", fields: f };
  }

  const photo = await uploadImage(formData.get("photo"), `${viewer.id}/portrait`);
  if (photo.error) return { error: photo.error, fields: f };

  const supabase = await createClient();
  const { error } = await supabase
    .from("instructors")
    .update({
      display_name: f.display_name,
      headline: f.headline || null,
      bio: f.bio || null,
      country: f.country || null,
      instagram: f.instagram || null,
      website: f.website || null,
      video_url: f.video_url || null,
      ...(photo.path ? { photo_path: photo.path } : {}),
    })
    .eq("id", viewer.id);
  if (error) return { error: error.message, fields: f };
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/instructors/${viewer.instructor?.slug}`);
  revalidatePath("/instructors");
  return { ok: true, message: "Saved. Your profile is live." };
}
