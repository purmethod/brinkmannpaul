import { getWeekend } from "@/lib/queries";
import { PICTURE_CACHE, PICTURE_SIZE, thursdayOf, weekendPicture } from "@/lib/share-picture";

/** The picture a shared weekend link shows (WhatsApp, Instagram, mail): the house's circle and the dates. */
export const size = PICTURE_SIZE.link;
export const contentType = "image/png";
export const alt = "A weekend retreat at the Wim Hof Center at Śnieżka, Poland: the dates, Thursday to Sunday.";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // the places from the house's settings; without the database the picture still shows the dates
  const places = await getWeekend(slug).then((w) => w?.places ?? null, () => null);
  return weekendPicture(thursdayOf(slug), places, "link", PICTURE_CACHE);
}
