import "server-only";
import { getWeekend } from "@/lib/queries";
import { formatWeekend, todayIso } from "@/lib/format";
import { daysBetween } from "@/lib/db/rules";
import { siteUrl } from "@/lib/env";
import { qrSvg } from "@/lib/qr";
import { PICTURE_CACHE, thursdayOf } from "@/lib/share-picture";
import { instructorText } from "@/lib/share-picture-route";

/** A QR code to print (a poster in the house, a flyer at an event) that opens a page of the house. */
export function qrResponse(path: string, file: string) {
  return new Response(qrSvg(`${siteUrl()}${path}`), {
    headers: {
      "Content-Type": "image/svg+xml",
      ...PICTURE_CACHE,
      "Content-Disposition": `inline; filename="wim-hof-center-${file}-qr.svg"`,
    },
  });
}

/** /retreats/weekend-…/qr.svg: as the weekend's page, only for weekends ahead, up to 400 days. */
export async function weekendQrRoute(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const thursday = thursdayOf(slug);
  const w = thursday ? await getWeekend(slug).catch(() => null) : null;
  const ahead = thursday ? daysBetween(todayIso(), thursday) : -1;
  if (!thursday || !w || ahead < 0 || ahead > 400) return new Response("Not found", { status: 404 });
  return qrResponse(`/retreats/${slug}`, formatWeekend(thursday, true).toLowerCase().replace(/[^a-z0-9]+/g, "-"));
}

/** /instructors/…/qr.svg: only for a profile that is on the website. */
export async function instructorQrRoute(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const found = await instructorText(slug);
  if (!found) return new Response("Not found", { status: 404 });
  return qrResponse(`/instructors/${found.slug}`, found.slug);
}
