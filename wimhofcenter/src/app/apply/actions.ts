"use server";

import { randomUUID } from "node:crypto";
import type { FormState } from "@/components/form-bits";
import { adminEmails } from "@/lib/auth";
import { isConfigured, siteUrl } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { extensionFor, IMAGE_TYPES, MAX_UPLOAD } from "@/lib/media";
import { createAdminClient } from "@/lib/supabase/admin";

const CERT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type ApplyState = (NonNullable<FormState> & { outcome?: "pending" | "declined" | "duplicate" | "member" }) | null;

function int(value: FormDataEntryValue | null): number | null {
  const n = Number(String(value ?? "").trim());
  return Number.isInteger(n) && n >= 0 ? n : null;
}

export async function submitApplication(_: ApplyState, formData: FormData): Promise<ApplyState> {
  const f = {
    full_name: String(formData.get("full_name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    country: String(formData.get("country") ?? "").trim(),
    cert_level: String(formData.get("cert_level") ?? ""),
    years: String(formData.get("years") ?? "").trim(),
    sessions: String(formData.get("sessions") ?? "").trim(),
    video_url: String(formData.get("video_url") ?? "").trim(),
    motivation: String(formData.get("motivation") ?? "").trim(),
    referral_code: String(formData.get("referral_code") ?? "").trim().toUpperCase(),
    phone: String(formData.get("phone") ?? "").trim(),
    instagram: String(formData.get("instagram") ?? "").trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/$/, ""),
    website: String(formData.get("website") ?? "").trim(),
    bio: String(formData.get("bio") ?? "").trim(),
  };
  const fail = (error: string): ApplyState => ({ error, fields: f });

  if (f.full_name.length < 2) return fail("Please enter your full name.");
  if (!EMAIL.test(f.email)) return fail("Please enter a valid e-mail address.");
  if (f.country.length < 2) return fail("Please enter your country.");
  const level = Number(f.cert_level);
  if (![1, 2, 3].includes(level)) return fail("Please choose your certification level.");
  const years = int(f.years);
  if (years === null || years > 80) return fail("Please enter your years of experience as a number.");
  const sessions = int(f.sessions);
  if (sessions === null || sessions > 100000) return fail("Please enter how many workshops or retreats you have led.");
  if (!/^https?:\/\/\S+\.\S+/.test(f.video_url)) return fail("Please add the link to your 2-minute video.");
  if (f.motivation.length < 1) return fail("Please tell us why you want to teach here.");
  if (f.motivation.length > 500) return fail("Your motivation can be 500 characters at most.");
  if (f.phone && !/^[+0-9 ()./-]{5,40}$/.test(f.phone)) return fail("Please check your phone number.");
  if (f.website && !/^https?:\/\/\S+\.\S+/.test(f.website)) return fail("Your website starts with https://");
  if (f.instagram.length > 80) return fail("Please check your Instagram name.");
  if (f.bio.length > 1000) return fail("About you can be 1000 characters at most.");

  // the rule, before anything is stored: Level 2+, or an invitation
  if (level < 2 && !f.referral_code) {
    return { outcome: "declined", fields: f };
  }

  const file = formData.get("certificate");
  if (!(file instanceof File) || file.size === 0) return fail("Please upload your certificate.");
  if (!CERT_TYPES.includes(file.type)) return fail("The certificate can be a PDF or a photo (JPG, PNG, HEIC).");
  if (file.size > MAX_UPLOAD) return fail("The certificate can be 4 MB at most.");

  const photo = formData.get("photo");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto && !IMAGE_TYPES.includes(photo.type)) return fail("The portrait can be a JPG, PNG or WebP photo.");
  if (hasPhoto && photo.size > MAX_UPLOAD) return fail("The portrait can be 4 MB at most.");

  if (!isConfigured) return fail("Applications open soon.");

  const admin = createAdminClient();
  const folder = `applications/${randomUUID()}`;
  const path = `${folder}/certificate.${extensionFor(file.type)}`;
  const photoPath = hasPhoto ? `${folder}/portrait.${extensionFor(photo.type)}` : null;
  const uploads = await Promise.all([
    admin.storage.from("certificates").upload(path, file, { contentType: file.type, upsert: false }),
    hasPhoto && photoPath
      ? admin.storage.from("certificates").upload(photoPath, photo, { contentType: photo.type, upsert: false })
      : Promise.resolve({ error: null }),
  ]);
  const stored = [path, ...(photoPath ? [photoPath] : [])];
  if (uploads.some((u) => u.error)) {
    console.error("[apply] upload", uploads.map((u) => u.error?.message).filter(Boolean).join("; "));
    await admin.storage.from("certificates").remove(stored);
    return fail("Your files could not be uploaded. Please try again.");
  }

  const { data, error } = await admin
    .rpc("submit_application", {
      p_full_name: f.full_name,
      p_email: f.email,
      p_country: f.country,
      p_cert_level: level,
      p_certificate_path: path,
      p_years_experience: years,
      p_sessions_led: sessions,
      p_video_url: f.video_url,
      p_motivation: f.motivation,
      p_referral_code: f.referral_code,
      p_phone: f.phone,
      p_website: f.website,
      p_instagram: f.instagram,
      p_bio: f.bio,
      p_photo_path: photoPath ?? undefined,
    })
    .single();

  if (error || !data || data.outcome !== "pending") {
    await admin.storage.from("certificates").remove(stored);
    if (error) {
      console.error("[apply]", error.message);
      return fail("Something went wrong. Please try again.");
    }
    return { outcome: (data?.outcome ?? "declined") as NonNullable<ApplyState>["outcome"], fields: f };
  }

  await Promise.all([
    sendMail({
      to: f.email,
      subject: "Your application · Wim Hof Center",
      heading: "Thank you for applying.",
      paragraphs: [
        `${f.full_name.split(" ")[0]}, your application to teach at the Wim Hof Center has arrived.`,
        "We look at every application ourselves: your certificate, your experience and your video. You will hear from us by e-mail.",
      ],
    }),
    sendMail({
      to: adminEmails(),
      subject: `New application · ${f.full_name} · Level ${level}${f.referral_code ? " · invited" : ""}`,
      heading: "A new instructor has applied.",
      paragraphs: [
        `${f.full_name} (${f.country}${f.phone ? `, ${f.phone}` : ""}), Level ${level}, ${years} years, ${sessions} workshops/retreats.`,
        f.referral_code ? `Invited with code ${f.referral_code}.` : "No invitation code.",
        `“${f.motivation}”`,
      ],
      cta: { label: "Review the application", url: `${siteUrl()}/admin/applications/${data.application_id}` },
    }),
  ]);

  return { ok: true, outcome: "pending" };
}
