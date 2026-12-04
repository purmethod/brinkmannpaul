"use client";

import Link from "next/link";
import { useActionState, useState, type ChangeEvent } from "react";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { submitApplication, type ApplyState } from "./actions";

const MAX = 500;
const BIO_MAX = 1000;
const LIMIT = 4 * 1024 * 1024; // per file
const TOTAL = 4.3 * 1024 * 1024; // everything sent at once (the host takes 4.5 MB)

/** Photos are made smaller in the browser before they are sent: quicker, and within the upload limit. */
async function shrink(file: File, max: number): Promise<File> {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 900 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid min-w-0 gap-x-10 gap-y-9 md:grid-cols-2 [&>*]:min-w-0">
      <legend className="mb-10 flex w-full items-baseline gap-5 border-t border-line pt-8">
        <span className="meta text-mute">{n}</span>
        <span className="title">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

export function ApplyForm({ account }: { account: string | null }) {
  const [state, action] = useActionState<ApplyState, FormData>(submitApplication, null);
  const [level, setLevel] = useState<string>(state?.fields?.cert_level ?? "");
  const [code, setCode] = useState<string>(state?.fields?.referral_code ?? "");
  const [motivation, setMotivation] = useState<string>(state?.fields?.motivation ?? "");
  const [bio, setBio] = useState<string>(state?.fields?.bio ?? "");
  const [files, setFiles] = useState<Record<string, { name: string; size: number; preview?: string }>>({});
  const [fileError, setFileError] = useState<string>("");

  async function pickFile(e: ChangeEvent<HTMLInputElement>, maxSide: number) {
    const input = e.target;
    const original = input.files?.[0];
    if (!original) {
      setFiles({ ...files, [input.name]: { name: "", size: 0 } });
      return;
    }
    const file = await shrink(original, maxSide);
    if (file !== original && typeof DataTransfer !== "undefined") {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
    }
    const preview = file.type.startsWith("image/") && input.name === "photo" ? URL.createObjectURL(file) : undefined;
    const next = { ...files, [input.name]: { name: original.name, size: file.size, preview } };
    const total = Object.values(next).reduce((sum, x) => sum + x.size, 0);
    setFiles(next);
    setFileError(
      file.size > LIMIT
        ? "This file is larger than 4 MB."
        : total > TOTAL
          ? "Together, the files can be about 4 MB. Please choose a smaller certificate (a photo or a light PDF)."
          : "",
    );
  }

  if (state?.outcome === "pending" && state.ok) {
    return (
      <div role="status" className="py-6">
        <p className="headline">Thank you.</p>
        <p className="lede mt-8 max-w-[28ch] text-mute">
          Your application has arrived. We look at every one ourselves. Your account shows where it stands.
        </p>
        <Link href="/me" className="arrow-link mt-10 text-[15px]">
          Your account <span aria-hidden="true">→</span>
        </Link>
      </div>
    );
  }
  if (state?.outcome === "declined") {
    return (
      <div role="status" className="py-6">
        <p className="eyebrow mb-6 text-mute">Thank you for your interest</p>
        <p className="headline">By invitation or Level 2+.</p>
        <p className="lede mt-8 max-w-[30ch] text-mute">
          The house welcomes Level 2 and Level 3 instructors, and those invited by an instructor who teaches here.
          When you have reached Level 2, or hold an invitation, we would love to hear from you again.
        </p>
      </div>
    );
  }

  const level1WithoutCode = level === "1" && code.trim() === "";
  const value = (k: string) => state?.fields?.[k];
  const photo = files.photo;

  return (
    <form
      action={action}
      className="flex flex-col gap-20"
      encType="multipart/form-data"
      onSubmit={(e) => {
        if (fileError) e.preventDefault();
      }}
    >
      <Section n="01" title="About you">
        <label className="field">
          <span className="field-label">Full name</span>
          <input className="input" name="full_name" autoComplete="name" required defaultValue={value("full_name")} />
        </label>
        {account ? (
          <div className="field">
            <span className="field-label">E-mail</span>
            <p className="input flex items-center text-mute">{account}</p>
            <input type="hidden" name="email" value={account} />
          </div>
        ) : (
          <>
            <label className="field">
              <span className="field-label">E-mail</span>
              <input className="input" name="email" type="email" autoComplete="username" inputMode="email" required defaultValue={value("email")} />
            </label>
            <label className="field">
              <span className="field-label">Choose a password</span>
              <input className="input" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
              <span className="field-hint">At least 8 characters. Your account for the house: you sign in with it once you are chosen.</span>
            </label>
          </>
        )}
        <label className="field">
          <span className="field-label">Phone · optional</span>
          <input className="input" name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="+31 6 …" defaultValue={value("phone")} />
        </label>
        <label className="field">
          <span className="field-label">Country</span>
          <input className="input" name="country" autoComplete="country-name" required defaultValue={value("country")} />
        </label>

        <div className="field md:col-span-2">
          <span className="field-label">Portrait · optional</span>
          <label className="file">
            {photo?.preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.preview} alt="" className="h-14 w-11 shrink-0 rounded-[4px] object-cover" />
            ) : (
              <span className="btn btn-line btn-sm pointer-events-none">Choose photo</span>
            )}
            <span className="truncate text-[15px] text-mute">{photo?.name || "For your profile"}</span>
            <input className="sr-only" type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => pickFile(e, 1600)} />
          </label>
        </div>

        <label className="field md:col-span-2">
          <span className="field-label flex justify-between">
            <span>About you · optional</span>
            <span className={bio.length > BIO_MAX ? "text-[#a12a1a]" : ""}>{bio.length}/{BIO_MAX}</span>
          </span>
          <textarea className="input" name="bio" maxLength={BIO_MAX} value={bio} onChange={(e) => setBio(e.target.value)} />
          <span className="field-hint block">Shown on your profile once you are approved.</span>
        </label>
        <label className="field">
          <span className="field-label">Instagram · optional</span>
          <input className="input" name="instagram" autoComplete="off" autoCapitalize="none" placeholder="@yourname" defaultValue={value("instagram")} />
        </label>
        <label className="field">
          <span className="field-label">Website · optional</span>
          <input className="input" name="website" type="url" inputMode="url" placeholder="https://" defaultValue={value("website")} />
        </label>
      </Section>

      <Section n="02" title="Your teaching">
        <label className="field">
          <span className="field-label">WHM certification level</span>
          <select className="input" name="cert_level" required value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="" disabled>Choose</option>
            <option value="1">Level 1</option>
            <option value="2">Level 2</option>
            <option value="3">Level 3</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">Years of experience</span>
          <input className="input" name="years" type="number" inputMode="numeric" min={0} max={80} required defaultValue={value("years")} />
        </label>
        <label className="field md:col-span-2">
          <span className="field-label">Workshops & retreats led</span>
          <input className="input" name="sessions" type="number" inputMode="numeric" min={0} required defaultValue={value("sessions")} />
        </label>

        <div className="field md:col-span-2">
          <span className="field-label">Certificate</span>
          <label className="file">
            <span className="btn btn-line btn-sm pointer-events-none">Choose file</span>
            <span className="truncate text-[15px] text-mute">{files.certificate?.name || "PDF or photo, up to 4 MB"}</span>
            <input
              className="sr-only"
              type="file"
              name="certificate"
              required
              accept="application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif"
              onChange={(e) => pickFile(e, 2400)}
            />
          </label>
          {fileError ? <p className="field-error" role="alert">{fileError}</p> : null}
        </div>

        <label className="field md:col-span-2">
          <span className="field-label">Video introduction · 2 minutes</span>
          <input className="input" name="video_url" type="url" inputMode="url" required placeholder="https://youtu.be/… or Vimeo, Drive" defaultValue={value("video_url")} />
        </label>

        <label className="field md:col-span-2">
          <span className="field-label flex justify-between">
            <span>Why do you want to teach here?</span>
            <span className={motivation.length > MAX ? "text-[#a12a1a]" : ""}>{motivation.length}/{MAX}</span>
          </span>
          <textarea className="input" name="motivation" maxLength={MAX} required value={motivation} onChange={(e) => setMotivation(e.target.value)} />
        </label>

        <label className="field md:col-span-2">
          <span className="field-label">Invitation code · optional</span>
          <input
            className="input font-mono uppercase tracking-[0.08em]"
            name="referral_code"
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="WH-XXXX-XXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <span className="field-hint block">
            {level1WithoutCode
              ? "Level 1 instructors join by invitation. Enter the code an instructor of the house gave you."
              : "From an instructor who teaches here."}
          </span>
        </label>
      </Section>

      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        {state?.outcome === "duplicate" ? (
          <p className="field-hint" role="status">We already have your application. You will hear from us.</p>
        ) : null}
        {state?.outcome === "member" ? (
          <p className="field-hint" role="status">You already teach here. Sign in through Account.</p>
        ) : null}
        {state?.fields?.known ? (
          <p className="field-hint" role="status">
            <Link href="/login?next=%2Fapply" className="link">Sign in</Link>, then send your application.
          </p>
        ) : null}
        <div>
          <SubmitButton pendingLabel="Sending…">Send application</SubmitButton>
        </div>
      </div>
    </form>
  );
}
