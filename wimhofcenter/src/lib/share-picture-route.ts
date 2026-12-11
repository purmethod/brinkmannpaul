import "server-only";
import { getWeekend } from "@/lib/queries";
import { formatWeekend, todayIso } from "@/lib/format";
import { daysBetween } from "@/lib/db/rules";
import { PICTURE_CACHE, thursdayOf, weekendPicture, type PictureFormat } from "@/lib/share-picture";

/** /retreats/weekend-…/story.png and post.png: the weekend for the house's Instagram, ready to post. */
export async function pictureRoute(params: Promise<{ slug: string }>, format: Exclude<PictureFormat, "link">) {
  const { slug } = await params;
  const thursday = thursdayOf(slug);
  const w = thursday ? await getWeekend(slug).catch(() => null) : null;
  // as the weekend's page: only weekends ahead, up to 400 days
  const ahead = thursday ? daysBetween(todayIso(), thursday) : -1;
  if (!thursday || !w || ahead < 0 || ahead > 400) return new Response("Not found", { status: 404 });
  const name = `wim-hof-center-${formatWeekend(thursday, true).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${format}.png`;
  return weekendPicture(thursday, w.places, format, { ...PICTURE_CACHE, "Content-Disposition": `inline; filename="${name}"` });
}
