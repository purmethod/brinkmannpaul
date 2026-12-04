"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-bits";
import { requireAdmin } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { formatRange } from "@/lib/format";
import { createLoginLink } from "@/lib/login-link";
import { sendMail } from "@/lib/mail";
import { notifyPromoted } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const first = (name: string) => name.split(" ")[0];

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

// ── applications

export async function approveApplication(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("*").eq("id", id).single();
  if (!app || app.status !== "pending") redirect(`/admin/applications/${id}`);

  // the applicant's account: existing (e.g. a participant) or new
  const admin = createAdminClient();
  const { data: existing } = await admin.from("profiles").select("id").eq("email", app.email.toLowerCase()).maybeSingle();
  let userId = existing?.id;
  if (!userId) {
    const created = await admin.auth.admin.createUser({
      email: app.email,
      email_confirm: true,
      user_metadata: { full_name: app.full_name },
    });
    if (created.error || !created.data.user) throw created.error ?? new Error("Could not create the account.");
    userId = created.data.user.id;
  }

  const { data: result, error } = await supabase
    .rpc("approve_application", { p_application_id: id, p_user_id: userId })
    .single();
  if (error || !result) throw error ?? new Error("Approval failed.");

  // the portrait from the application becomes the profile photo
  if (app.photo_path) {
    const { data: blob } = await admin.storage.from("certificates").download(app.photo_path);
    if (blob) {
      const path = `${userId}/portrait-${Date.now()}.${app.photo_path.split(".").pop() ?? "jpg"}`;
      const up = await admin.storage.from("media").upload(path, blob, { contentType: blob.type || "image/jpeg", upsert: false });
      if (up.error) console.error("[approve] portrait", up.error.message);
      else await admin.from("instructors").update({ photo_path: path }).eq("id", userId).is("photo_path", null);
    }
  }

  const link = await createLoginLink(app.email, "/dashboard");
  await sendMail({
    to: app.email,
    subject: "Welcome to the house · Wim Hof Center",
    heading: "You have been chosen.",
    paragraphs: [
      `${first(app.full_name)}, the house would like you to teach at the Wim Hof Center.`,
      "Your dashboard is open: the house calendar, your retreats, your profile. Sign in with the link below. Next time, sign in with your e-mail at wimhofcenter.com/login.",
      `Three invitations are yours to pass on, one instructor each:\n${result.codes.join("\n")}`,
    ],
    cta: { label: "Open your dashboard", url: link },
    footnote: "This sign-in link works once and expires in one hour.",
  });
  refresh();
  redirect(`/admin/applications/${id}`);
}

export async function rejectApplication(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("full_name, email, status").eq("id", id).single();
  const { error } = await supabase.rpc("reject_application", { p_application_id: id });
  if (error) throw error;
  if (app) {
    await sendMail({
      to: app.email,
      subject: "Your application · Wim Hof Center",
      heading: "Thank you for applying.",
      paragraphs: [
        `${first(app.full_name)}, thank you for the time you gave your application, and for your video.`,
        "The house teaches with a very small circle of instructors, and we are not able to invite you at this moment. This is not a judgement on your teaching. We wish you strength and joy in your practice.",
      ],
    });
  }
  refresh();
  redirect(`/admin/applications/${id}`);
}

// ── retreats

async function instructorEmail(instructorId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("email, full_name").eq("id", instructorId).single();
  return data;
}

export async function approveRetreat(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: r, error } = await supabase
    .from("retreats")
    .update({ status: "approved", review_note: null })
    .eq("id", id)
    .select("title, slug, starts_on, ends_on, instructor_id")
    .single();
  if (error || !r) throw error ?? new Error("Not found");
  const to = await instructorEmail(r.instructor_id);
  if (to) {
    await sendMail({
      to: to.email,
      subject: `Approved · ${r.title}`,
      heading: "Your retreat is public.",
      paragraphs: [
        `${r.title}, ${formatRange(r.starts_on, r.ends_on)}, is now open for registration. The days in the house are confirmed.`,
      ],
      cta: { label: "View the retreat", url: `${siteUrl()}/retreats/${r.slug}` },
    });
  }
  refresh();
}

export async function rejectRetreat(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  const supabase = await createClient();
  const { data: r, error } = await supabase
    .from("retreats")
    .update({ status: "rejected", review_note: note || null })
    .eq("id", id)
    .select("id, title, instructor_id")
    .single();
  if (error || !r) throw error ?? new Error("Not found");
  const to = await instructorEmail(r.instructor_id);
  if (to) {
    await sendMail({
      to: to.email,
      subject: `Not approved · ${r.title}`,
      heading: "Your retreat needs another look.",
      paragraphs: [
        `The house did not approve ${r.title} as it stands. The days in the house are released.`,
        ...(note ? [`The house: “${note}”`] : []),
        "You can change the retreat and submit it again.",
      ],
      cta: { label: "Open the retreat", url: `${siteUrl()}/dashboard/retreats/${r.id}` },
    });
  }
  refresh();
}

export async function cancelRetreat(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: r, error } = await supabase
    .from("retreats")
    .update({ status: "cancelled" })
    .eq("id", id)
    .select("title, starts_on, ends_on")
    .single();
  if (error || !r) throw error ?? new Error("Not found");
  const { data: people } = await supabase
    .from("registrations")
    .select("email, full_name")
    .eq("retreat_id", id)
    .in("status", ["confirmed", "waitlisted"]);
  await Promise.all(
    (people ?? []).map((p) =>
      sendMail({
        to: p.email,
        subject: `Cancelled · ${r.title}`,
        heading: "This retreat will not take place.",
        paragraphs: [
          `${first(p.full_name)}, we are sorry: ${r.title}, ${formatRange(r.starts_on, r.ends_on)}, has been cancelled.`,
          "We will contact you personally about any payment.",
        ],
      }),
    ),
  );
  refresh();
}

// ── house calendar

export async function setBeds(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const beds = Number(String(formData.get("beds") ?? "").trim());
  if (!Number.isInteger(beds) || beds < 1 || beds > 200) return { error: "Enter a number of beds between 1 and 200." };
  const supabase = await createClient();
  const { error } = await supabase.from("house_settings").update({ beds }).eq("id", true);
  if (error) return { error: error.message };
  refresh();
  return { ok: true, message: `The house sleeps ${beds}. New retreats take at most ${beds} participants.` };
}

export async function blockDays(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireAdmin();
  const start = String(formData.get("start") ?? "");
  const end = String(formData.get("end") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  const supabase = await createClient();
  const { error } = await supabase.from("house_blocks").insert({ starts_on: start, ends_on: end, note: note || null, created_by: viewer.id });
  if (error) return { error: error.message.replace(/^.*?: /, "") };
  refresh();
  return { ok: true, message: `${formatRange(start, end)} closed.` };
}

export async function releaseBlock(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("house_blocks").delete().eq("id", String(formData.get("id") ?? ""));
  refresh();
}

export async function decideBooking(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision") === "confirm" ? "confirmed" : "declined";
  const supabase = await createClient();
  const { error } = await supabase.from("house_bookings").update({ status: decision }).eq("id", id);
  if (error) console.error("[booking]", error.message);
  refresh();
}

// ── registrations

export async function setPaidStatus(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const status = String(formData.get("paid_status") ?? "unpaid") as "unpaid" | "pending" | "paid" | "refunded" | "waived";
  await supabase.from("registrations").update({ paid_status: status }).eq("id", String(formData.get("id") ?? ""));
  refresh();
}

export async function adminCancelRegistration(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_registration", { p_registration_id: String(formData.get("id") ?? "") });
  if (error) throw error;
  await notifyPromoted((data ?? []).map((r) => r.promoted_id).filter(Boolean));
  refresh();
}

// ── instructors

export async function setInstructorStatus(formData: FormData) {
  await requireAdmin();
  const status = formData.get("status") === "approved" ? "approved" : "rejected";
  const supabase = await createClient();
  await supabase.from("instructors").update({ status }).eq("id", String(formData.get("id") ?? ""));
  refresh();
}

// ───────────── help build the center

const PLAQUE_STATUSES = ["paid", "approved", "installed", "cancelled"];

/** Review a paid place: correct the text, accept it, mark it as on the house, or cancel it. */
export async function updatePlaque(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const inscription = String(formData.get("inscription") ?? "").trim().replace(/\s+/g, " ");
  if (!PLAQUE_STATUSES.includes(status)) return { error: "Choose a status." };
  if (inscription.length < 1 || inscription.length > 60) return { error: "The text has 1 to 60 characters." };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("plaques")
    .select("status, email, full_name, spot_info:plaque_spots(label)")
    .eq("id", id)
    .maybeSingle();
  if (!before) return { error: "This place was not found." };
  if (before.status === "held" || before.status === "expired") return { error: "This place was never paid." };

  const { error } = await supabase.from("plaques").update({ status, inscription }).eq("id", id);
  if (error) return { error: error.message };

  const where = (before.spot_info?.label ?? "the house").toLowerCase();
  if (status !== before.status && status === "approved") {
    await sendMail({
      to: before.email,
      subject: "Your text is accepted · Wim Hof Center",
      heading: "Your text goes into wood.",
      paragraphs: [
        `${first(before.full_name)}, your plaque for ${where} reads: “${inscription}”.`,
        "We write to you again when it is on the house.",
      ],
    });
  }
  if (status !== before.status && status === "installed") {
    await sendMail({
      to: before.email,
      subject: "Your plaque is on the house · Wim Hof Center",
      heading: "Your name is on the house.",
      paragraphs: [
        `${first(before.full_name)}, your plaque is in its place at ${where}: “${inscription}”.`,
        "Come and see it. Thank you for building the house with us.",
      ],
      cta: { label: "See the house", url: `${siteUrl()}/house` },
    });
  }
  refresh();
  return { ok: true, message: status === "cancelled" ? "Cancelled. Refund the payment in Stripe." : "Saved." };
}

/** How many places a spot has, and what one costs. */
export async function updateSpot(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const key = String(formData.get("key") ?? "");
  const places = Number(String(formData.get("places") ?? "").trim());
  const euros = Number(String(formData.get("price") ?? "").trim());
  if (!Number.isInteger(places) || places < 0 || places > 500) return { error: "Places: a number from 0 to 500." };
  if (!Number.isInteger(euros) || euros < 1 || euros > 100000) return { error: "Price: whole euros from 1 to 100,000." };
  const supabase = await createClient();
  const { error } = await supabase.from("plaque_spots").update({ places, price_cents: euros * 100 }).eq("key", key);
  if (error) return { error: error.message };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function markIdea(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["new", "read", "archived"].includes(status)) return;
  const supabase = await createClient();
  await supabase.from("ideas").update({ status }).eq("id", id);
  refresh();
}
