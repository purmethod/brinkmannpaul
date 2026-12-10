import { requireInstructor } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { instructorOf, userById } from "@/lib/db/rules";
import { hasPassword } from "@/lib/password";
import { fileUrl } from "@/lib/db/views";
import { PasswordForm } from "@/app/account/password-form";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const viewer = await requireInstructor();
  const db = await getDb();
  const me = instructorOf(db, viewer.id);
  return (
    <div className="max-w-4xl">
      <h1 className="headline mb-4">Profile</h1>
      <p className="mb-14 max-w-[52ch] text-mute">
        This is how participants meet you on the website: a photo, a line, a few words about how you teach.
      </p>
      {me ? <ProfileForm initial={me} photo={fileUrl(me.photo_path)} /> : null}
      <div id="password" className="hairline mt-20 scroll-mt-28 pt-14">
        <PasswordForm hasPassword={hasPassword(userById(db, viewer.id)?.password)} />
      </div>
    </div>
  );
}
