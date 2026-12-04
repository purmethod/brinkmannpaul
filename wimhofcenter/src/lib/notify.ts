import "server-only";
import { siteUrl } from "@/lib/env";
import { formatRange } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { createAdminClient } from "@/lib/supabase/admin";

/** People who just moved up from the waitlist get a note at once. */
export async function notifyPromoted(registrationIds: string[]) {
  if (registrationIds.length === 0) return;
  const admin = createAdminClient();
  const { data } = await admin
    .from("registrations")
    .select("email, full_name, retreat:retreats(title, slug, starts_on, ends_on)")
    .in("id", registrationIds);
  await Promise.all(
    (data ?? []).map((r) =>
      r.retreat
        ? sendMail({
            to: r.email,
            subject: `A place opened · ${r.retreat.title}`,
            heading: "A place opened for you.",
            paragraphs: [
              `${r.full_name.split(" ")[0]}, a place opened on ${r.retreat.title}, ${formatRange(r.retreat.starts_on, r.retreat.ends_on)}. It is yours now: you moved up from the waitlist.`,
              "If you can no longer come, please cancel in your account so the next person can join.",
            ],
            cta: { label: "Your retreats", url: `${siteUrl()}/me` },
          })
        : Promise.resolve(false),
    ),
  );
}
