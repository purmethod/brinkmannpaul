import { redirect } from "next/navigation";
import { getViewer, homeFor } from "@/lib/auth";

/** One door for everyone: admin → /admin, instructor → /dashboard, participant → /me. */
export default async function AccountPage() {
  const viewer = await getViewer();
  redirect(viewer ? homeFor(viewer) : "/login");
}
