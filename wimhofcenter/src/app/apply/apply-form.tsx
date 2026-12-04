"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import { submitApplication, type ApplyState } from "./actions";

const MAX = 500;

export function ApplyForm() {
  const [state, action] = useActionState<ApplyState, FormData>(submitApplication, null);
  const [level, setLevel] = useState<string>(state?.fields?.cert_level ?? "");
  const [code, setCode] = useState<string>(state?.fields?.referral_code ?? "");
  const [motivation, setMotivation] = useState<string>(state?.fields?.motivation ?? "");
  const [fileName, setFileName] = useState<string>("");
  const [fileError, setFileError] = useState<string>("");

  if (state?.outcome === "pending" && state.ok) {
    return (
      <div role="status" className="py-6">
        <p className="headline">Thank you.</p>
        <p className="lede mt-8 max-w-[28ch] text-mute">
          Your application has arrived. We look at every one ourselves and write to you by e-mail.
        </p>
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

  return (
    <form action={action} className="grid gap-x-10 gap-y-9 md:grid-cols-2" encType="multipart/form-data">
      <label className="field">
        <span className="field-label">Full name</span>
        <input className="input" name="full_name" autoComplete="name" required defaultValue={value("full_name")} />
      </label>
      <label className="field">
        <span className="field-label">E-mail</span>
        <input className="input" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={value("email")} />
      </label>
      <label className="field">
        <span className="field-label">Country</span>
        <input className="input" name="country" autoComplete="country-name" required defaultValue={value("country")} />
      </label>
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
      <label className="field">
        <span className="field-label">Workshops & retreats led</span>
        <input className="input" name="sessions" type="number" inputMode="numeric" min={0} required defaultValue={value("sessions")} />
      </label>

      <div className="field md:col-span-2">
        <span className="field-label">Certificate</span>
        <label className="file">
          <span className="btn btn-line btn-sm pointer-events-none">Choose file</span>
          <span className="truncate text-[15px] text-mute">{fileName || "PDF or photo, up to 4 MB"}</span>
          <input
            className="sr-only"
            type="file"
            name="certificate"
            required
            accept="application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setFileName(file?.name ?? "");
              setFileError(file && file.size > 4 * 1024 * 1024 ? "This file is larger than 4 MB." : "");
            }}
          />
        </label>
        {fileError ? <p className="field-error">{fileError}</p> : null}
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

      <div className="flex flex-col gap-4 md:col-span-2">
        <FormMessage state={state} />
        {state?.outcome === "duplicate" ? (
          <p className="field-hint" role="status">We already have your application. You will hear from us.</p>
        ) : null}
        {state?.outcome === "member" ? (
          <p className="field-hint" role="status">You already teach here. Sign in through Account.</p>
        ) : null}
        <div>
          <SubmitButton pendingLabel="Sending…">Send application</SubmitButton>
        </div>
      </div>
    </form>
  );
}
