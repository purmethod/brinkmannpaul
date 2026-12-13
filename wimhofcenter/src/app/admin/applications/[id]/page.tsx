import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/status-pill";
import { formatDateTime } from "@/lib/format";
import { getDb } from "@/lib/db";
import { applicantIs, callInvitation, houseTime, instructorOf, mailByHand, MAX_TRIES, nextCall } from "@/lib/db/rules";
import { fileUrl } from "@/lib/db/views";
import { siteUrl } from "@/lib/env";
import { mailtoOf } from "@/lib/mailto";
import { mailConfigured } from "@/lib/outbox";
import { approveApplication, markSentByHand, rejectApplication } from "../../actions";
import { requireAdmin } from "@/lib/auth";

export default async function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  await requireAdmin(); // every admin page checks for itself, not only the layout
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
  const decline = mail(
    "Your application · Wim Hof Center",
    `${first},\n\nthank you for applying to teach at the Wim Hof Center.\n\nThe house teaches with a small circle of instructors, and we are not able to invite you at this moment. This is not a judgement on your teaching. We wish you strength and joy in your practice.\n\nWim Hof Center`,
  );
  // with the next call set, the invitation carries its date and link
  const now = new Date().toISOString();
  const invitation = nextCall(db, now) ? callInvitation(db, a.full_name, now) : null;
  const call = invitation
    ? mail(invitation.subject, `${invitation.body}\n\nWim Hof Center`)
    : mail(
        "Our video call · Wim Hof Center",
        `${first},\n\nthank you for applying to teach at the Wim Hof Center. We would like to meet you in our group video call with the new instructors:\n\n[date, time (Polish time), link]\n\nIt takes about 45 minutes. Please reply to this e-mail to say you come.\n\nWim Hof Center`,
      );
  const note = mail("Welcome · Wim Hof Center", `${first},\n\n`);
  const ready = mailConfigured();
  // without a mailbox the welcome waits: the admin sends it from their own mail, with the link to the dashboard
  const welcome = db.mails.find((m) => m.topic === `welcome:${a.id}`);
  const welcomeByHand =
    welcome && !welcome.sent_at && (!ready || welcome.tries >= MAX_TRIES) ? mailByHand(db, welcome.id, new Date().toISOString()) : null;
  const what = applicantIs(a).replaceAll(", ", " · ");

  const facts: (readonly [string, React.ReactNode])[] = [
    ["E-mail", <a key="e" className="link" href={`mailto:${a.email}`}>{a.email}</a>],
    ["Is", what || "—"],
    ["Profile", a.profile_url ? <a key="u" className="link break-all" href={a.profile_url} target="_blank" rel="noreferrer">{a.profile_url.replace(/^https?:\/\//, "")}</a> : "—"],
    ...(a.instagram ? [["Instagram", <a key="i" className="link" href={`https://instagram.com/${a.instagram}`} target="_blank" rel="noreferrer">@{a.instagram}</a>] as const] : []),
    ["Invited by", inviter ? `${inviter.display_name} (${a.referral_code})` : "—"],
    ["Applied", formatDateTime(a.created_at)],
    ...(a.invited_to ? [["Video call", `Invited for ${houseTime(a.invited_to)} (Polish time)`] as const] : []),
    // from the earlier, longer application
    ...(a.phone ? [["Phone", <a key="p" className="link" href={`tel:${a.phone.replace(/[^+0-9]/g, "")}`}>{a.phone}</a>] as const] : []),
    ...(a.country ? [["Country", a.country] as const] : []),
    ...(a.certificate_path ? [["Level", `Level ${a.cert_level}`] as const] : []),
    ...(a.years_experience ? [["Experience", `${a.years_experience} years`] as const] : []),
    ...(a.sessions_led ? [["Led", `${a.sessions_led} workshops & retreats`] as const] : []),
    ...(a.website ? [["Website", <a key="w" className="link break-all" href={a.website} target="_blank" rel="noreferrer">{a.website.replace(/^https?:\/\//, "")}</a>] as const] : []),
  ];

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
        {a.motivation ? <blockquote className="lede mt-10 border-l border-line pl-6 text-mute">“{a.motivation}”</blockquote> : null}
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
        {a.profile_url ? (
          <a className="btn btn-line" href={a.profile_url} target="_blank" rel="noreferrer">Open the profile ↗</a>
        ) : null}
        {a.video_url ? <a className="btn btn-line" href={a.video_url} target="_blank" rel="noreferrer">Watch the video ↗</a> : null}
        {cert ? <a className="btn btn-line" href={cert} target="_blank" rel="noreferrer">Open the certificate ↗</a> : null}
        {a.status === "pending" ? (
          <>
            <p className="text-[14px] leading-[1.6] text-mute">Meet them in the group video call first, then approve.</p>
            <a className="btn btn-line" href={call}>Invite to the video call ↗</a>
          </>
        ) : null}
        {a.status === "pending" ? (
          <div className="hairline mt-6 flex flex-col gap-3 pt-8">
            <form action={approveApplication}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton
                className="btn btn-ink w-full"
                question={ready
                  ? `Approve ${a.full_name}? They get a welcome e-mail with the link to their dashboard.`
                  : `Approve ${a.full_name}? Then send the welcome from your own mail: the next page has it ready.`}
              >
                Approve
              </ConfirmButton>
            </form>
            <form action={rejectApplication}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton className="btn btn-line w-full" question={`Decline ${a.full_name}?`}>
                Decline
              </ConfirmButton>
            </form>
            <p className="text-[13px] text-mute">
              {ready ? "Approved: a welcome e-mail goes out at once." : "Approved: you send the welcome from your own mail, written for you."}{" "}
              Declined: no e-mail; write to them yourself.
            </p>
          </div>
        ) : (
          <div className="hairline mt-6 flex flex-col gap-4 pt-8">
            <p className="text-[14px] text-mute">Decided {a.reviewed_at ? formatDateTime(a.reviewed_at) : ""}.</p>
            {a.status === "approved" && welcomeByHand ? (
              <>
                <p className="notice text-[15px]">
                  The welcome has not gone out yet{ready ? "" : ": the house has no mailbox yet"}. Send it from your own mail. It holds {first}&apos;s
                  link to the dashboard, good for 7 days.
                </p>
                <a className="btn btn-ink" href={mailtoOf(welcomeByHand, siteUrl())}>Send the welcome ↗</a>
                <form action={markSentByHand}>
                  <input type="hidden" name="id" value={welcomeByHand.id} />
                  <ConfirmButton className="btn btn-line btn-sm" question="Did the welcome go out from your mail?">Mark as sent</ConfirmButton>
                </form>
              </>
            ) : (
              <>
                {a.status === "approved" && welcome ? (
                  <p className="text-[14px] text-mute">The welcome e-mail with the link to the dashboard has gone out.</p>
                ) : null}
                <a className="btn btn-ink" href={a.status === "approved" ? note : decline}>
                  Write to {first} ↗
                </a>
                <p className="text-[13px] text-mute">Opens your own mail{a.status === "approved" ? "" : " with a prepared letter"}.</p>
              </>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
