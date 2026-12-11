import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { addDays, formatWeekend, parseDay } from "@/lib/format";

/**
 * A weekend as a picture, in the house's look: the circle, the dates in the house's serif, where and
 * how many. "link" is what a shared link shows; "story" (Instagram story, 9:16) and "post" (4:5) are
 * for the house's own posts. Nothing that changes (free, full) is on it.
 */
export type PictureFormat = "link" | "story" | "post";
export const PICTURE_SIZE: Record<PictureFormat, { width: number; height: number }> = {
  link: { width: 1200, height: 630 },
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1350 },
};

const INK = "#0a0a0a";
const MUTE = "#5c5c58";
const PAPER = "#f4f4f1";

const asset = (name: string) => readFile(join(process.cwd(), "assets/og", name));

/** The Thursday in an address like weekend-2027-01-14, or null. */
export const thursdayOf = (slug: string) => /^weekend-(\d{4}-\d{2}-\d{2})$/.exec(slug)?.[1] ?? null;

export async function weekendPicture(
  thursday: string | null,
  places: number | null,
  format: PictureFormat,
  headers: Record<string, string> = {},
): Promise<ImageResponse> {
  const [font, logo] = await Promise.all([asset("InstrumentSerif-Regular.ttf"), asset("logo-circle.jpg")]);
  const dates = thursday ? formatWeekend(thursday) : null;
  const year = thursday ? String(parseDay(addDays(thursday, 3)).y) : null;
  const where = dates ? "Thursday to Sunday · Śnieżka, Poland" : "Śnieżka, Poland";
  const offer = places ? `Only ${places} places · Applying is free` : "Applying is free";
  const circle = `data:image/jpeg;base64,${logo.toString("base64")}`;
  const size = PICTURE_SIZE[format];
  const tall = format !== "link";
  // a story keeps clear of the app's own bars at the top and bottom
  const pad = format === "story" ? "250px 80px" : format === "post" ? "110px 80px" : "0 80px";
  const scale = tall ? 1.45 : 1;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: tall ? "column" : "row",
          alignItems: "center",
          justifyContent: tall ? "center" : "flex-start",
          background: PAPER,
          padding: pad,
          fontFamily: "Serif",
          color: INK,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not shown on a page */}
        <img src={circle} width={tall ? (format === "story" ? 560 : 420) : 380} height={tall ? (format === "story" ? 560 : 420) : 380} alt="" />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: tall ? "center" : "flex-start",
            textAlign: tall ? "center" : "left",
            marginLeft: tall ? 0 : 64,
            marginTop: tall ? 70 : 0,
          }}
        >
          <div style={{ fontSize: 26 * scale, letterSpacing: 5 * scale, color: MUTE }}>WEEKEND RETREAT</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: tall ? "center" : "flex-start", marginTop: 18 * scale, fontSize: 88 * scale, lineHeight: 1 }}>
            <span>{dates ?? "Thursday to Sunday"}</span>
            {year ? <span>{year}</span> : null}
          </div>
          <div style={{ marginTop: 40 * scale, fontSize: 32 * scale, color: MUTE }}>{where}</div>
          <div style={{ marginTop: 6 * scale, fontSize: 32 * scale }}>{offer}</div>
          {tall ? <div style={{ marginTop: 60 * scale, fontSize: 30 * scale, letterSpacing: 2 * scale, color: MUTE }}>wimhofcenter.com</div> : null}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Serif", data: font, style: "normal", weight: 400 }], headers },
  );
}

/** Served from the edge: it changes only with the house's number of beds. */
export const PICTURE_CACHE = { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" };
