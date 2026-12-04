"use server";

import { randomUUID } from "node:crypto";
import type { FormState } from "@/components/form-bits";
import { clientIp, getViewer, startSession } from "@/lib/auth";
import { allowRequest, hasStore, messageOf, transact } from "@/lib/db";
import { RuleError, submitApplication as submitRule } from "@/lib/db/rules";
import { extensionFor, IMAGE_TYPES, MAX_UPLOAD, removeFiles, storeFile } from "@/lib/media";
import { hashPassword, passwordProblem } from "@/lib/password";

const CERT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type ApplyState = (NonNullable<FormState> & { outcome?: "pending" | "declined" | "duplicate" | "member" }) | null;

function int(value: FormDataEntryValue | null): number | null {
  const n = Number(String(value ?? "").trim());
  return Number.isInteger(n) && n >= 0 ? n : null;
}

export async function submitApplication(_: ApplyState, formData: FormData): Promise<ApplyState> {
  const viewer = await getViewer();
  const password = String(formData.get("password") ?? "");
  const f = {
    full_name: String(formData.get("full_name") ?? "").trim(),
    email: viewer ? viewer.email : String(formData.get("email") ?? "").trim().toLowerCase(),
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
  if (!viewer) {
    const problem = passwordProblem(password);
    if (problem) return fail(problem);
  }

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

  if (!hasStore()) return fail("Applications open soon.");
  if (!(await allowRequest(`apply:${f.email}`, 5, 60)) || !(await allowRequest(`apply-ip:${await clientIp()}`, 10, 60))) {
    return fail("Too many attempts. Please try again in an hour.");
  }

  const folder = `applications/${randomUUID()}`;
  const path = `${folder}/certificate.${extensionFor(file.type)}`;
  const photoPath = hasPhoto ? `${folder}/portrait.${extensionFor(photo.type)}` : null;
  const stored = [path, ...(photoPath ? [photoPath] : [])];
  try {
    await Promise.all([storeFile(path, file), hasPhoto && photoPath ? storeFile(photoPath, photo) : Promise.resolve()]);
  } catch (error) {
    console.error("[apply] upload", error);
    await removeFiles(stored);
    return fail("Your files could not be uploaded. Please try again.");
  }

  const hash = viewer ? null : await hashPassword(password);
  let result;
  try {
    result = await transact((db, now) => {
      const r = submitRule(
        db,
        applicationInput(f, level, years!, sessions!, path, photoPath),
        viewer ? { userId: viewer.id } : { passwordHash: hash! },
        now,
      );
      return {
        outcome: r.outcome,
        session: !viewer && r.user ? { secret: db.secret, user: { id: r.user.id, password: r.user.password } } : null,
      };
    });
  } catch (error) {
    await removeFiles(stored);
    if (error instanceof RuleError && error.code === "exists") {
      return { error: "This e-mail already has an account. Please sign in first, then apply.", fields: { ...f, known: "1" } };
    }
    return fail(messageOf(error));
  }

  if (result.outcome !== "pending") {
    await removeFiles(stored);
    return { outcome: result.outcome, fields: f };
  }
  if (result.session) await startSession(result.session.secret, result.session.user);
  return { ok: true, outcome: "pending" };
}

function applicationInput(
  f: { full_name: string; email: string; country: string; video_url: string; motivation: string; referral_code: string; phone: string; website: string; instagram: string; bio: string },
  level: number,
  years: number,
  sessions: number,
  certificatePath: string,
  photoPath: string | null,
) {
  return {
    full_name: f.full_name,
    email: f.email,
    country: f.country,
    cert_level: level,
    certificate_path: certificatePath,
    years_experience: years,
    sessions_led: sessions,
    video_url: f.video_url,
    motivation: f.motivation,
    referral_code: f.referral_code || null,
    phone: f.phone || null,
    website: f.website || null,
    instagram: f.instagram || null,
    bio: f.bio || null,
    photo_path: photoPath,
  };
}
