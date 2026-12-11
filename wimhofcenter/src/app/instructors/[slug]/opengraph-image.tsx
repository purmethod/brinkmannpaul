import { instructorText } from "@/lib/share-picture-route";
import { housePicture, PICTURE_CACHE, PICTURE_SIZE } from "@/lib/share-picture";

/** The picture a shared profile link shows: the house's circle and the instructor's name. */
export const size = PICTURE_SIZE.link;
export const contentType = "image/png";
export const alt = "An instructor of the Wim Hof Center at Śnieżka, Poland.";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await instructorText(slug);
  const text = found?.text ?? { eyebrow: "THE INSTRUCTORS OF THE HOUSE", big: ["Instructors"], where: "Śnieżka, Poland", offer: "Weekends from Thursday to Sunday" };
  return housePicture(text, "link", PICTURE_CACHE);
}
