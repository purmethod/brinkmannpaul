import { pagePictureRoute } from "@/lib/share-picture-route";
import { PICTURE_SIZE } from "@/lib/share-picture";

/** The picture a shared link to this page shows. */
export const size = PICTURE_SIZE.link;
export const contentType = "image/png";
export const alt = "Apply as an instructor at the Wim Hof Center: teach where the method was born.";

export default async function Image() {
  return pagePictureRoute("apply", "link");
}
