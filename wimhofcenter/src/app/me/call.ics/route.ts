import { redirect } from "next/navigation";
import { site } from "@/content/site";
import { getViewer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { nextCall } from "@/lib/db/rules";
import { icsFile, icsResponse } from "@/lib/ics";
import { fill } from "@/i18n";
import { getMessages } from "@/i18n/server";

export const dynamic = "force-dynamic";

/** The group video call for the calendar, with its link: only for an applicant invited to it. */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/me");
  const db = await getDb();
  const call = nextCall(db, new Date().toISOString());
  const invited = call && db.applications.some((a) => a.user_id === viewer.id && a.status === "pending" && a.invited_to === call.at);
  if (!call || !invited) return new Response("Not found", { status: 404 });
  const { t } = await getMessages();
  const body = icsFile({
    uid: `call-${call.at.replace(/\D/g, "")}@wimhofcenter.com`,
    title: fill(t.share.callTitle, { site: site.name }),
    at: { start: call.at, end: new Date(Date.parse(call.at) + 45 * 60_000).toISOString() },
    location: call.link,
    description: fill(t.share.callJoin, { link: call.link }),
    url: call.link,
  });
  return icsResponse(body, "wim-hof-center-video-call.ics");
}
