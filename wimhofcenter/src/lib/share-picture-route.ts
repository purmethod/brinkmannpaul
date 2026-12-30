import "server-only";
import { getBeds, getInstructor, getWeekend } from "@/lib/queries";
import { profileReady, teaches } from "@/lib/db/views";
import { formatWeekend, todayIso } from "@/lib/format";
import { daysBetween, placesFor } from "@/lib/db/rules";
import { housePicture, nameLines, PICTURE_CACHE, thursdayOf, weekendPicture, type PictureFormat, type PictureText } from "@/lib/share-picture";

/** /retreats/weekend-…/story.png and post.png: the weekend for the house's Instagram, ready to post. */
export async function pictureRoute(params: Promise<{ slug: string }>, format: Exclude<PictureFormat, "link">) {
  const { slug } = await params;
  const thursday = thursdayOf(slug);
  const w = thursday ? await getWeekend(slug).catch(() => null) : null;
  // as the weekend's page: only weekends ahead, up to 400 days
  const ahead = thursday ? daysBetween(todayIso(), thursday) : -1;
  if (!thursday || !w || ahead < 0 || ahead > 400) return new Response("Not found", { status: 404 });
  const name = `wim-hof-center-${formatWeekend(thursday, true).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${format}.png`;
  return weekendPicture(thursday, w.places, format, { ...PICTURE_CACHE, "Content-Disposition": `inline; filename="${name}"` });
}

/** An instructor of the house, by name and what they teach: only for a profile that is on the website. */
export async function instructorText(slug: string): Promise<{ text: PictureText; slug: string } | null> {
  const i = await getInstructor(slug).catch(() => null);
  if (!i || !profileReady(i)) return null;
  const what = teaches(i);
  return {
    slug: i.slug,
    text: {
      eyebrow: "INSTRUCTOR OF THE HOUSE",
      big: nameLines(i.display_name),
      where: what ? `${what} · Śnieżka, Poland` : "Śnieżka, Poland",
      offer: "Weekends from Thursday to Sunday",
    },
  };
}

/** /instructors/…/story.png and post.png: for the instructor to post that they teach here. */
export async function instructorPictureRoute(params: Promise<{ slug: string }>, format: Exclude<PictureFormat, "link">) {
  const { slug } = await params;
  const found = await instructorText(slug);
  if (!found) return new Response("Not found", { status: 404 });
  const name = `wim-hof-center-${found.slug}-${format}.png`;
  return housePicture(found.text, format, { ...PICTURE_CACHE, "Content-Disposition": `inline; filename="${name}"` });
}

/** The two asks of the house, for a post: choose a weekend, or apply to teach. */
export type PagePicture = "retreats" | "apply" | "build" | "house" | "instructors";

const PAGE_FILE: Record<PagePicture, string> = {
  retreats: "choose-your-weekend",
  apply: "teach-here",
  build: "build-it-with-us",
  house: "the-house",
  instructors: "instructors",
};

export async function pageText(page: PagePicture): Promise<PictureText> {
  if (page === "build") {
    return { eyebrow: "SUPPORT THE CENTER", big: ["Build it", "with us."], where: "Bring an idea, support the build,", offer: "or leave your name on the house." };
  }
  if (page === "house") {
    return { eyebrow: "ŚNIEŻKA · POLAND", big: ["The House"], where: "At the foot of Śnieżka, Poland.", offer: "Three nights where it all began." };
  }
  if (page === "instructors") {
    return { eyebrow: "THE INSTRUCTORS OF THE HOUSE", big: ["Instructors"], where: "They lead the weekends", offer: "where the method was born." };
  }
  if (page === "apply") {
    return { eyebrow: "APPLY AS AN INSTRUCTOR", big: ["Teach where the", "method was born."], where: "The house fills the weekend; you lead it.", offer: "Śnieżka, Poland" };
  }
  const places = await getBeds().then(placesFor, () => null);
  return {
    eyebrow: places ? `ONLY ${places} PLACES A WEEKEND` : "WEEKEND RETREATS",
    big: ["Choose your", "weekend."],
    where: "Thursday to Sunday · Śnieżka, Poland",
    offer: "Applying is free",
  };
}

/** /retreats/story.png, /apply/post.png and the like. */
export async function pagePictureRoute(page: PagePicture, format: PictureFormat) {
  const name = `wim-hof-center-${PAGE_FILE[page]}-${format}.png`;
  return housePicture(await pageText(page), format, { ...PICTURE_CACHE, "Content-Disposition": `inline; filename="${name}"` });
}
