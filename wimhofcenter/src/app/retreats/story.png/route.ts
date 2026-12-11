import { pagePictureRoute } from "@/lib/share-picture-route";

export async function GET() {
  return pagePictureRoute("retreats", "story");
}
