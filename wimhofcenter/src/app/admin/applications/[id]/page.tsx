import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { formatDateTime } from "@/lib/format";
import { getDb } from "@/lib/db";
import { instructorOf } from "@/lib/db/rules";
import { fileUrl } from "@/lib/db/views";
import { approveApplication, rejectApplication } from "../../actions";

export default async function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  const db = await getDb();
  const a = db.applications.find((x) => x.id === id);
  if (!a) notFound();

  const code = a.referral_code ? db.codes.find((c) => c.code === a.referral_code) : undefined;
  const inviter = code ? instructorOf(db, code.instructor_id) : null;
  const cert = fileUrl(a.certificate_path);
  const portrait = fileUrl(a.photo_path);
  const first = a.full_name.split(" ")[0];
  const mail = (subject: string, body: string) =>
    `mailto:${a.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const welcome = mail(
    "Welcome to the house · Wim Hof Center",
    `${first},\n\nthe house would like you to teach at the Wim Hof Center.\n\nSign in at https://wimhofcenter.com/login with this e-mail and the password you chose when you applied. Your dashboard is open: the house calendar, your retreats, your profile, and three invitations to pass on.\n\nWim Hof Center`,
  );
  const decline = mail(
    "Your application · Wim Hof Center",
    `${first},\n\nthank you for the time you gave your application, and for your video.\n\nThe house teaches with a very small circle of instructors, and we are not able to invite you at this moment. This is not a judgement on your teaching. We wish you strength and joy in your practice.\n\nWim Hof Center`,
  );

  const facts = [
    ["E-mail", <a key="e" className="link" href={`mailto:${a.email}`}>{a.email}</a>],
    ["Phone", a.phone ? <a key="p" className="link" href={`tel:${a.phone.replace(/[^+0-9]/g, "")}`}>{a.phone}</a> : "—"],
    ["Country", a.country],
    ["Level", `Level ${a.cert_level}`],
    ["Experience", `${a.years_experience} years`],
    ["Led", `${a.sessions_led} workshops & retreats`],
    ["Invited by", inviter ? `${inviter.display_name} (${a.referral_code})` : "—"],
    ["Instagram", a.instagram ? <a key="i" className="link" href={`https://instagram.com/${a.instagram}`} target="_blank" rel="noreferrer">@{a.instagram}</a> : "—"],
    ["Website", a.website ? <a key="w" className="link break-all" href={a.website} target="_blank" rel="noreferrer">{a.website.replace(/^https?:\/\//, "")}</a> : "—"],
    ["Applied", formatDateTime(a.created_at)],
  ] as const;

  return (
    <div className="grid gap-16 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Link href="/admin/applications" className="eyebrow mb-6 inline-block text-mute">← Applications</Link>
        <div className="mb-6"><StatusPill status={a.status === "approved" ? "approved" : a.status} label={a.status === "approved" ? "Approved" : undefined} /></div>
        <div className="flex items-end gap-6">
          {portrait ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={portrait} alt={`Portrait of ${a.full_name}`} className="h-28 w-22 shrink-0 rounded-[4px] object-cover" />
          ) : null}
          <h1 className="headline">{a.full_name}</h1>
        </div>
        <blockquote className="lede mt-10 border-l border-line pl-6 text-mute">“{a.motivation}”</blockquote>
        {a.bio ? (
          <div className="mt-10">
            <p className="eyebrow mb-3 text-mute">About · for the public profile</p>
            <p className="max-w-[60ch] whitespace-pre-line text-[16px] leading-[1.65]">{a.bio}</p>
          </div>
        ) : null}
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
        {cert ? (
          <a className="btn btn-line" href={cert} target="_blank" rel="noreferrer">Open the certificate ↗</a>
        ) : (
          <p className="notice">Certificate not found.</p>
        )}
        {a.status === "pending" ? (
          <div className="hairline mt-6 flex flex-col gap-3 pt-8">
            <form action={approveApplication}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton className="btn btn-ink w-full" question={`Approve ${a.full_name}? Their dashboard opens with three invitations.`}>
                Approve
              </ConfirmButton>
            </form>
            <form action={rejectApplication}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton className="btn btn-line w-full" question={`Decline ${a.full_name}?`}>
                Decline
              </ConfirmButton>
            </form>
            <p className="text-[13px] text-mute">They see the decision when they sign in. Write to them yourself afterwards.</p>
          </div>
        ) : (
          <div className="hairline mt-6 flex flex-col gap-4 pt-8">
            <p className="text-[14px] text-mute">Decided {a.reviewed_at ? formatDateTime(a.reviewed_at) : ""}.</p>
            <a className="btn btn-ink" href={a.status === "approved" ? welcome : decline}>
              Write to {first} ↗
            </a>
            <p className="text-[13px] text-mute">Opens your own mail with a prepared letter.</p>
          </div>
        )}
      </aside>
    </div>
  );
}
