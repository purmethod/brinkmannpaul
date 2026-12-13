import { site } from "@/content/site";
import { thursdayOfSlug } from "@/lib/db/rules";
import { siteUrl } from "@/lib/env";
import { addDays } from "@/lib/format";
import { icsFile, icsResponse } from "@/lib/ics";
import { fill } from "@/i18n";
import { weekendIn } from "@/i18n/format";
import { getMessages } from "@/i18n/server";

/** A weekend for the calendar: Thursday to Sunday, all day. Nothing about the person. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const thursday = thursdayOfSlug(slug);
  if (!thursday) return new Response("Not found", { status: 404 });
  const { locale, t } = await getMessages();
  const body = icsFile({
    uid: `${slug}@wimhofcenter.com`,
    title: fill(t.share.icsTitle, { site: site.name, date: weekendIn(thursday, locale, { year: true }) }),
    days: { from: thursday, until: addDays(thursday, 4) },
    location: `${site.name}, ${site.place.replace(" · ", ", ")}`,
    description: t.share.ics,
    url: `${siteUrl()}/retreats/${slug}`,
  });
  return icsResponse(body, `wim-hof-center-${thursday}.ics`);
}
