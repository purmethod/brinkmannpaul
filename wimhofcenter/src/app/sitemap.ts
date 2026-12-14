import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { getInstructors, getWeekends } from "@/lib/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [weekends, instructors] = await Promise.all([getWeekends(26), getInstructors()]);
  return [
    ...["", "/house", "/waterfall", "/retreats", "/science", "/microbiome", "/men", "/live", "/wim", "/foundation", "/instructors", "/apply", "/build", "/contact"].map((p) => ({ url: `${base}${p}` })),
    ...weekends.filter((w) => w.state !== "booked" && w.state !== "cancelled").map((w) => ({ url: `${base}/retreats/${w.slug}` })),
    ...instructors.map((i) => ({ url: `${base}/instructors/${i.slug}` })),
  ];
}
