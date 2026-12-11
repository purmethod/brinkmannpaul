import { pagePictureRoute } from "@/lib/share-picture-route";
import { PICTURE_SIZE } from "@/lib/share-picture";

/** The picture a shared link to this page shows. */
export const size = PICTURE_SIZE.link;
export const contentType = "image/png";
export const alt = "Weekend retreats at the Wim Hof Center at Śnieżka, Poland: choose your weekend.";

export default async function Image() {
  return pagePictureRoute("retreats", "link");
}
