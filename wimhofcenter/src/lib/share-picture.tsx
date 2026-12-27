import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { addDays, formatWeekend, parseDay } from "@/lib/format";

/**
 * A weekend or an instructor as a picture, in the site's look: the site's logo (the foundation over the Wim Hof Center,
 * as the header sets it) on the honeycomb, the big lines in the house type, two lines below. "link" is what a shared
 * link shows; "story" (Instagram story, 9:16) and "post" (4:5) are to post. Nothing that changes (free, full) is on it.
 * The logo and the honeycomb are pictures made from the site: brand/share/make.cjs.
 */
export type PictureFormat = "link" | "story" | "post";
export const PICTURE_SIZE: Record<PictureFormat, { width: number; height: number }> = {
  link: { width: 1200, height: 630 },
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1350 },
};

// the site's colours: ink and the muted ink (AA on the pale honeycomb)
const INK = "#003846";
const MUTE = "#4a6770";
/** the logo picture's own proportions (assets/og/logo.png) */
const LOGO_RATIO = 298 / 1200;

const asset = (name: string) => readFile(join(process.cwd(), "assets/og", name));
const picture = async (name: string) => `data:image/png;base64,${(await asset(name)).toString("base64")}`;

/** The Thursday in an address like weekend-2027-01-14, or null. */
export const thursdayOf = (slug: string) => /^weekend-(\d{4}-\d{2}-\d{2})$/.exec(slug)?.[1] ?? null;

/** What a picture says: a small line above, the big lines, and two lines below. */
export type PictureText = { eyebrow: string; big: string[]; where: string; offer: string };

/** A weekend: its dates, where, and how many places. */
export function weekendText(thursday: string | null, places: number | null): PictureText {
  const dates = thursday ? formatWeekend(thursday) : null;
  const year = thursday ? String(parseDay(addDays(thursday, 3)).y) : null;
  return {
    eyebrow: "WEEKEND RETREAT",
    big: dates && year ? [dates, year] : ["Thursday to Sunday"],
    where: dates ? "Thursday to Sunday · Śnieżka, Poland" : "Śnieżka, Poland",
    offer: places ? `Only ${places} places · Applying is free` : "Applying is free",
  };
}

/** A long name on two lines, first names above the family name. */
export function nameLines(name: string): string[] {
  const n = name.trim().replace(/\s+/g, " ");
  const cut = n.lastIndexOf(" ");
  return n.length > 16 && cut > 0 ? [n.slice(0, cut), n.slice(cut + 1)] : [n];
}

export function weekendPicture(thursday: string | null, places: number | null, format: PictureFormat, headers: Record<string, string> = {}) {
  return housePicture(weekendText(thursday, places), format, headers);
}

export async function housePicture(text: PictureText, format: PictureFormat, headers: Record<string, string> = {}): Promise<ImageResponse> {
  const [regular, bold, logo, ground] = await Promise.all([
    asset("Barlow-Regular.ttf"),
    asset("Barlow-Bold.ttf"),
    picture("logo.png"),
    picture(`ground-${format}.png`),
  ]);
  const size = PICTURE_SIZE[format];
  const tall = format !== "link";
  // a story keeps clear of the app's own bars at the top and bottom
  const scale = tall ? 1.45 : 1;
  const logoWidth = format === "story" ? 760 : format === "post" ? 640 : 400;
  // the big lines fit the picture: about 0.56 em a letter in the house type, bold
  const room = size.width - 160;
  const longest = Math.max(...text.big.map((l) => l.length), 1);
  const big = Math.min(76 * scale, Math.floor(room / (0.56 * longest)));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Barlow", color: INK }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not shown on a page */}
        <img src={ground} width={size.width} height={size.height} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "0 80px",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not shown on a page */}
          <img src={logo} width={logoWidth} height={Math.round(logoWidth * LOGO_RATIO)} alt="" />
          <div style={{ marginTop: 48 * scale, fontSize: 24 * scale, fontWeight: 400, letterSpacing: 5 * scale, color: MUTE }}>{text.eyebrow}</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 14 * scale, fontSize: big, fontWeight: 700, lineHeight: 1.02 }}>
            {text.big.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
          {/* a long line below wraps inside the picture */}
          <div style={{ marginTop: 30 * scale, fontSize: 30 * scale, fontWeight: 400, color: MUTE, maxWidth: room }}>{text.where}</div>
          <div style={{ marginTop: 4 * scale, fontSize: 30 * scale, fontWeight: 700, maxWidth: room }}>{text.offer}</div>
          {tall ? <div style={{ marginTop: 64 * scale, fontSize: 28 * scale, fontWeight: 400, letterSpacing: 2 * scale, color: MUTE }}>wimhofcenter.com</div> : null}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Barlow", data: regular, style: "normal", weight: 400 },
        { name: "Barlow", data: bold, style: "normal", weight: 700 },
      ],
      headers,
    },
  );
}

/** Served from the edge: it changes only with the house's number of beds. */
export const PICTURE_CACHE = { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" };
