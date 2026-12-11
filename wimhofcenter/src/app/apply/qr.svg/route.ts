import { qrResponse } from "@/lib/qr-route";

export async function GET() {
  return qrResponse("/apply", "teach-here");
}
