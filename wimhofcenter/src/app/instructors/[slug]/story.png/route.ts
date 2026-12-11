import { instructorPictureRoute } from "@/lib/share-picture-route";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  return instructorPictureRoute(params, "story");
}
