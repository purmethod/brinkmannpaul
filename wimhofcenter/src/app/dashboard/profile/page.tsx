import { requireInstructor } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { instructorOf } from "@/lib/db/rules";
import { fileUrl } from "@/lib/db/views";
import { PasswordForm } from "@/app/account/password-form";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const viewer = await requireInstructor();
  const me = instructorOf(await getDb(), viewer.id);
  return (
    <div className="max-w-4xl">
      <h1 className="headline mb-4">Profile</h1>
      <p className="mb-14 max-w-[52ch] text-mute">
        This is how participants meet you on the website: a photo, a line, a few words about how you teach.
      </p>
      {me ? <ProfileForm initial={me} photo={fileUrl(me.photo_path)} /> : null}
      <div className="hairline mt-20 pt-14">
        <PasswordForm />
      </div>
    </div>
  );
}
