import { site } from "@/content/site";
import { thursdayOfSlug } from "@/lib/db/rules";
import { siteUrl } from "@/lib/env";
import { addDays, formatWeekend } from "@/lib/format";
import { icsFile, icsResponse } from "@/lib/ics";

/** A weekend for the calendar: Thursday to Sunday, all day. Nothing about the person. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const thursday = thursdayOfSlug(slug);
  if (!thursday) return new Response("Not found", { status: 404 });
  const body = icsFile({
    uid: `${slug}@wimhofcenter.com`,
    title: `${site.name} weekend, ${formatWeekend(thursday, true)}`,
    days: { from: thursday, until: addDays(thursday, 4) },
    location: `${site.name}, ${site.place.replace(" · ", ", ")}`,
    description: "Arrive on Thursday, leave on Sunday.",
    url: `${siteUrl()}/retreats/${slug}`,
  });
  return icsResponse(body, `wim-hof-center-${thursday}.ics`);
}
