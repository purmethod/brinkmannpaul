import { requireInstructor } from "@/lib/auth";
import { signedMedia } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const viewer = await requireInstructor();
  const supabase = await createClient();
  const { data: me } = await supabase
    .from("instructors")
    .select("display_name, headline, bio, country, instagram, website, video_url, photo_path, cert_level")
    .eq("id", viewer.id)
    .single();
  const images = await signedMedia(supabase, [me?.photo_path]);
  return (
    <div className="max-w-4xl">
      <h1 className="headline mb-4">Profile</h1>
      <p className="mb-14 max-w-[52ch] text-mute">This is how the public meets you. Level {me?.cert_level} is set by the house.</p>
      {me ? <ProfileForm initial={me} photo={me.photo_path ? images[me.photo_path] ?? null : null} /> : null}
    </div>
  );
}
