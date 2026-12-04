import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { approveApplication, rejectApplication } from "../../actions";

export default async function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: a } = await supabase.from("applications").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();

  const [{ data: cert }, { data: inviter }] = await Promise.all([
    supabase.storage.from("certificates").createSignedUrl(a.certificate_path, 600),
    a.referral_code
      ? supabase.from("referral_codes").select("instructor:instructors(display_name, slug)").eq("code", a.referral_code).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const facts = [
    ["E-mail", <a key="e" className="link" href={`mailto:${a.email}`}>{a.email}</a>],
    ["Country", a.country],
    ["Level", `Level ${a.cert_level}`],
    ["Experience", `${a.years_experience} years`],
    ["Led", `${a.sessions_led} workshops & retreats`],
    ["Invited by", inviter?.instructor ? `${inviter.instructor.display_name} (${a.referral_code})` : "—"],
    ["Applied", formatDateTime(a.created_at)],
  ] as const;

  return (
    <div className="grid gap-16 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Link href="/admin/applications" className="eyebrow mb-6 inline-block text-mute">← Applications</Link>
        <div className="mb-6"><StatusPill status={a.status === "approved" ? "approved" : a.status} label={a.status === "approved" ? "Approved" : undefined} /></div>
        <h1 className="headline">{a.full_name}</h1>
        <blockquote className="lede mt-10 border-l border-line pl-6 text-mute">“{a.motivation}”</blockquote>
        <dl className="hairline mt-12">
          {facts.map(([k, v]) => (
            <div key={k} className="grid grid-cols-3 gap-4 border-b border-line py-4">
              <dt className="eyebrow pt-1 text-mute">{k}</dt>
              <dd className="col-span-2 text-[16px]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <aside className="flex flex-col gap-6 lg:col-span-4 lg:col-start-9">
        <a className="btn btn-line" href={a.video_url} target="_blank" rel="noreferrer">Watch the video ↗</a>
        {cert?.signedUrl ? (
          <a className="btn btn-line" href={cert.signedUrl} target="_blank" rel="noreferrer">Open the certificate ↗</a>
        ) : (
          <p className="notice">Certificate not found.</p>
        )}
        {a.status === "pending" ? (
          <div className="hairline mt-6 flex flex-col gap-3 pt-8">
            <form action={approveApplication}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton className="btn btn-ink w-full" question={`Approve ${a.full_name}? They receive access and three invitations by e-mail.`}>
                Approve
              </ConfirmButton>
            </form>
            <form action={rejectApplication}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton className="btn btn-line w-full" question={`Decline ${a.full_name}? They receive a kind e-mail.`}>
                Decline
              </ConfirmButton>
            </form>
            <p className="text-[13px] text-mute">Both send an e-mail automatically.</p>
          </div>
        ) : (
          <p className="text-[14px] text-mute">Decided {a.reviewed_at ? formatDateTime(a.reviewed_at) : ""}.</p>
        )}
      </aside>
    </div>
  );
}
