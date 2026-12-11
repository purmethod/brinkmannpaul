import { weekendQrRoute } from "@/lib/qr-route";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  return weekendQrRoute(params);
}
