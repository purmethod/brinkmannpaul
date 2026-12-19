import { readDbNow } from "@/lib/db";
import { houseCalendarFor, syncAirbnb } from "@/lib/airbnb";

export const dynamic = "force-dynamic";

/**
 * The calendar Airbnb imports for one listing (/api/airbnb/<token>.ics): every night closed except
 * the free nights of the weekend retreats. Before answering, the listing's own Airbnb calendar is read
 * again if it is due, so what Airbnb gets back is as fresh as it can be.
 */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const token = file.replace(/\.ics$/, "");
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return new Response("Not found", { status: 404 });
  let db = await readDbNow();
  if (!db.airbnb_calendars.some((c) => c.token === token)) return new Response("Not found", { status: 404 });
  // at most a few seconds: Airbnb does not wait long
  await Promise.race([syncAirbnb(), new Promise((resolve) => setTimeout(resolve, 6_000))]);
  db = await readDbNow();
  const cal = db.airbnb_calendars.find((c) => c.token === token);
  if (!cal) return new Response("Not found", { status: 404 });
  return new Response(houseCalendarFor(db, cal), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="wimhofcenter-${cal.token.slice(0, 6)}.ics"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
