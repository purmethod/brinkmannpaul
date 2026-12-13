"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form-bits";
import { Picture } from "@/components/picture";
import { saveProfile } from "../actions";
import type { Messages } from "@/i18n";

type Profile = {
  display_name: string;
  headline: string | null;
  bio: string | null;
  country: string | null;
  instagram: string | null;
  website: string | null;
  video_url: string | null;
};

export function ProfileForm({ initial, photo, words: d }: { initial: Profile; photo: string | null; words: Messages["dashboard"] }) {
  const [state, action] = useActionState<FormState, FormData>(saveProfile, null);
  const v = (k: keyof Profile) => state?.fields?.[k] ?? initial[k] ?? "";
  return (
    <form action={action} className="grid gap-x-10 gap-y-9 md:grid-cols-2" encType="multipart/form-data">
      <div className="flex items-end gap-6 md:col-span-2">
        {photo ? (
          <div className="h-36 w-28 shrink-0 overflow-hidden">
            <Picture src={photo} alt={d.portrait} />
          </div>
        ) : null}
        <label className="file flex-1">
          <span className="btn btn-line btn-sm pointer-events-none">{d.newPortrait}</span>
          <span className="text-[15px] text-mute">{photo ? d.portraitHint : d.noPortrait}</span>
          <input className="sr-only" type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/avif" />
        </label>
      </div>
      <label className="field">
        <span className="field-label">{d.name}</span>
        <input className="input" name="display_name" required defaultValue={v("display_name")} />
      </label>
      <label className="field">
        <span className="field-label">{d.country}</span>
        <input className="input" name="country" defaultValue={v("country")} />
      </label>
      <label className="field md:col-span-2">
        <span className="field-label">{d.headline}</span>
        <input className="input" name="headline" maxLength={140} defaultValue={v("headline")} />
      </label>
      <label className="field md:col-span-2">
        <span className="field-label">{d.story2}</span>
        <textarea className="input !min-h-[200px]" name="bio" maxLength={2000} defaultValue={v("bio")} />
        <span className="field-hint">{d.storyHint}</span>
      </label>
      <label className="field">
        <span className="field-label">Instagram</span>
        <input className="input" name="instagram" placeholder="@name" defaultValue={v("instagram")} />
      </label>
      <label className="field">
        <span className="field-label">{d.website}</span>
        <input className="input" name="website" type="url" placeholder="https://" defaultValue={v("website")} />
      </label>
      <label className="field md:col-span-2">
        <span className="field-label">{d.video}</span>
        <input className="input" name="video_url" type="url" placeholder="https://" defaultValue={v("video_url")} />
      </label>
      <div className="flex flex-col gap-4 md:col-span-2">
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel={d.saving}>{d.save}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
