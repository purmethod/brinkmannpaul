import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { addDays, formatWeekend, parseDay } from "@/lib/format";
import { getWeekend } from "@/lib/queries";

/**
 * The picture a shared weekend link shows (WhatsApp, Instagram, mail): the house's circle and the
 * dates. Nothing that changes (free, full) is on it: apps keep a preview for a long time.
 */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A weekend retreat at the Wim Hof Center at Śnieżka, Poland: the dates, Thursday to Sunday.";

const INK = "#0a0a0a";
const MUTE = "#5c5c58";
const PAPER = "#f4f4f1";

const asset = (name: string) => readFile(join(process.cwd(), "assets/og", name));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const thursday = /^weekend-(\d{4}-\d{2}-\d{2})$/.exec(slug)?.[1] ?? null;
  // the places from the house's settings; without the database the picture still shows the dates
  const places = await getWeekend(slug).then((w) => w?.places ?? null, () => null);
  const [font, logo] = await Promise.all([asset("InstrumentSerif-Regular.ttf"), asset("logo-circle.jpg")]);

  const dates = thursday ? formatWeekend(thursday) : null;
  const year = thursday ? String(parseDay(addDays(thursday, 3)).y) : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: PAPER, padding: "0 80px", fontFamily: "Serif" }}>
        <img src={`data:image/jpeg;base64,${logo.toString("base64")}`} width={380} height={380} alt="" />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 64, color: INK }}>
          <div style={{ fontSize: 26, letterSpacing: 5, color: MUTE }}>WEEKEND RETREAT</div>
          {dates ? (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 18, fontSize: 88, lineHeight: 1 }}>
              <span>{dates}</span>
              <span>{year}</span>
            </div>
          ) : (
            <div style={{ marginTop: 18, fontSize: 88, lineHeight: 1 }}>Thursday to Sunday</div>
          )}
          <div style={{ marginTop: 40, fontSize: 32, color: MUTE }}>{dates ? "Thursday to Sunday · Śnieżka, Poland" : "Śnieżka, Poland"}</div>
          <div style={{ marginTop: 6, fontSize: 32 }}>{places ? `Only ${places} places · Applying is free` : "Applying is free"}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Serif", data: font, style: "normal", weight: 400 }],
      // made once, then served from the edge: it changes only with the house's number of beds
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" },
    },
  );
}
