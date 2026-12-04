"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form-bits";
import { getViewer } from "@/lib/auth";
import { formatPrice, formatRange } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function registerForRetreat(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Please sign in first." };

  const retreatId = String(formData.get("retreat_id") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const health = formData.get("health") === "on";
  const waiver = formData.get("waiver") === "on";
  const fields = { full_name: fullName, phone };

  if (fullName.length < 2) return { error: "Please enter your full name.", fields };
  if (!/^[+0-9 ()./-]{5,40}$/.test(phone)) return { error: "Please enter a phone number we can reach you on.", fields };
  if (!health) return { error: "Please confirm the health statement.", fields };
  if (!waiver) return { error: "Please accept the liability waiver.", fields };

  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("register_for_retreat", {
      p_retreat_id: retreatId,
      p_full_name: fullName,
      p_phone: phone,
      p_health_confirmed: health,
      p_waiver_accepted: waiver,
    })
    .single();
  if (error || !data) return { error: error?.message ?? "Registration failed.", fields };

  const { data: retreat } = await supabase
    .from("retreats")
    .select("slug, title, starts_on, ends_on, price_cents, currency, instructor:instructors(display_name)")
    .eq("id", retreatId)
    .single();

  if (retreat) {
    const when = formatRange(retreat.starts_on, retreat.ends_on);
    const confirmed = data.status === "confirmed";
    await sendMail({
      to: viewer.email,
      subject: confirmed ? `You're in · ${retreat.title}` : `Waitlist · ${retreat.title}`,
      heading: confirmed ? "Your place is held." : "You are on the waitlist.",
      paragraphs: confirmed
        ? [
            `${fullName.split(" ")[0]}, you are registered for ${retreat.title} with ${retreat.instructor?.display_name}, ${when}, at the Wim Hof Center in Stroe.`,
            `Price: ${formatPrice(retreat.price_cents, retreat.currency)}. We will be in touch about payment and what to bring.`,
          ]
        : [
            `${retreat.title} is full right now. You are number ${data.waitlist_position} on the waitlist.`,
            "If a place opens, it is yours automatically and we will write to you at once.",
          ],
      cta: { label: "Your retreats", url: `${siteUrl()}/me` },
    });
  }

  revalidatePath("/retreats");
  revalidatePath("/");
  return {
    ok: true,
    message: data.status === "confirmed" ? "confirmed" : `waitlisted:${data.waitlist_position ?? ""}`,
  };
}
