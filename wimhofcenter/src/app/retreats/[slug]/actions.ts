"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { FormState } from "@/components/form-bits";
import { adminEmails, getViewer } from "@/lib/auth";
import { isConfigured, siteUrl } from "@/lib/env";
import { formatPrice, formatRange } from "@/lib/format";
import { allowRequest, createLoginLinkFor } from "@/lib/login-link";
import { sendMail } from "@/lib/mail";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

type Outcome = { status: "confirmed" | "waitlisted"; waitlist_position: number | null; is_new: boolean };

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

/**
 * Join a retreat. Signed in: for yourself. Not signed in: direct booking with name, e-mail and
 * phone. The place is held at once; the confirmation carries a link to sign in and manage it.
 */
export async function registerForRetreat(_: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();

  const retreatId = String(formData.get("retreat_id") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = viewer ? viewer.email : String(formData.get("email") ?? "").trim().toLowerCase();
  const health = formData.get("health") === "on";
  const waiver = formData.get("waiver") === "on";
  const fields = { full_name: fullName, phone, email };

  if (fullName.length < 2 || fullName.length > 120) return { error: "Please enter your full name.", fields };
  if (!viewer && (!EMAIL.test(email) || email.length > 200)) return { error: "Please enter a valid e-mail address.", fields };
  if (!/^[+0-9 ()./-]{5,40}$/.test(phone)) return { error: "Please enter a phone number we can reach you on.", fields };
  if (!health) return { error: "Please confirm the health statement.", fields };
  if (!waiver) return { error: "Please accept the liability waiver.", fields };
  if (!isConfigured) return { error: "Booking opens soon.", fields };

  let outcome: Outcome;
  let manageUrl = `${siteUrl()}/me`;

  if (viewer) {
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
    if (error || !data) return { error: error?.message ?? "Booking failed. Please try again.", fields };
    outcome = { status: data.status as Outcome["status"], waitlist_position: data.waitlist_position, is_new: true };
  } else {
    // direct booking: throttled per address and per connection
    const [byMail, byIp] = await Promise.all([
      allowRequest(`book:${email}`, 5, 15),
      allowRequest(`book-ip:${await clientIp()}`, 20, 60),
    ]);
    if (!byMail || !byIp) return { error: "Too many bookings at once. Please wait a few minutes.", fields };

    try {
      const link = await createLoginLinkFor(email, "/me", fullName);
      manageUrl = link.url;
      const { data, error } = await createAdminClient()
        .rpc("register_for_retreat_as", {
          p_user_id: link.userId,
          p_retreat_id: retreatId,
          p_full_name: fullName,
          p_phone: phone,
          p_health_confirmed: health,
          p_waiver_accepted: waiver,
        })
        .single();
      if (error || !data) return { error: error?.message ?? "Booking failed. Please try again.", fields };
      outcome = { status: data.status as Outcome["status"], waitlist_position: data.waitlist_position, is_new: data.is_new };
    } catch (error) {
      console.error("[book]", error);
      return { error: "Something went wrong. Please try again.", fields };
    }
  }

  const admin = createAdminClient();
  const { data: retreat } = await admin
    .from("retreats")
    .select("slug, title, starts_on, ends_on, price_cents, currency, seats_taken, capacity, instructor:instructors(display_name, profile:profiles(email))")
    .eq("id", retreatId)
    .single();

  if (retreat) {
    const when = formatRange(retreat.starts_on, retreat.ends_on);
    const confirmed = outcome.status === "confirmed";
    const first = fullName.split(" ")[0];
    await sendMail({
      to: email,
      subject: !outcome.is_new
        ? `Already on the list · ${retreat.title}`
        : confirmed
          ? `You're in · ${retreat.title}`
          : `Waitlist · ${retreat.title}`,
      heading: !outcome.is_new
        ? "You are already on the list."
        : confirmed
          ? "Your place is held."
          : "You are on the waitlist.",
      paragraphs: confirmed
        ? [
            `${first}, you are registered for ${retreat.title} with ${retreat.instructor?.display_name}, ${when}, at the Wim Hof Center in Poland.`,
            `Price: ${formatPrice(retreat.price_cents, retreat.currency)}. We will be in touch about payment and what to bring.`,
          ]
        : [
            `${retreat.title} is full right now. You are number ${outcome.waitlist_position} on the waitlist.`,
            "If a place opens, it is yours automatically and we will write to you at once.",
          ],
      cta: { label: "Your retreats", url: manageUrl },
      footnote: viewer
        ? undefined
        : "The link signs you in once and expires in one hour. Later, sign in with your e-mail at wimhofcenter.com/login. Not you? Reply to this e-mail and we remove the booking.",
    });

    if (outcome.is_new) {
      const instructorMail = retreat.instructor?.profile?.email;
      await sendMail({
        to: [...adminEmails(), ...(instructorMail ? [instructorMail] : [])],
        subject: `${confirmed ? "New participant" : "Waitlist"} · ${retreat.title} · ${retreat.seats_taken}/${retreat.capacity}`,
        heading: confirmed ? "A place has been taken." : "Someone joined the waitlist.",
        paragraphs: [`${fullName} (${email}, ${phone}) for ${retreat.title}, ${when}.`],
        cta: { label: "Open the retreat", url: `${siteUrl()}/retreats/${retreat.slug}` },
      });
    }
  }

  revalidatePath("/retreats");
  revalidatePath(`/retreats/${retreat?.slug ?? ""}`);
  revalidatePath("/");
  return {
    ok: true,
    message: !outcome.is_new ? "already" : outcome.status === "confirmed" ? "confirmed" : `waitlisted:${outcome.waitlist_position ?? ""}`,
    fields: { email },
  };
}
