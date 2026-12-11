import { pagePictureRoute } from "@/lib/share-picture-route";
import { PICTURE_SIZE } from "@/lib/share-picture";

/** The picture a shared link to this page shows. */
export const size = PICTURE_SIZE.link;
export const contentType = "image/png";
export const alt = "The house of the Wim Hof Center at the foot of Śnieżka, Poland.";

export default async function Image() {
  return pagePictureRoute("house", "link");
}
