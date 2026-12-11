import { pagePictureRoute } from "@/lib/share-picture-route";
import { PICTURE_SIZE } from "@/lib/share-picture";

/** The picture a shared link to this page shows. */
export const size = PICTURE_SIZE.link;
export const contentType = "image/png";
export const alt = "Build the Wim Hof Center with us: an idea, a support, or your name on the house.";

export default async function Image() {
  return pagePictureRoute("build", "link");
}
