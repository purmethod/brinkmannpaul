import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { getInstructors, getUpcomingRetreats } from "@/lib/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [retreats, instructors] = await Promise.all([getUpcomingRetreats(), getInstructors()]);
  return [
    ...["", "/house", "/retreats", "/instructors", "/apply", "/build"].map((p) => ({ url: `${base}${p}` })),
    ...retreats.map((r) => ({ url: `${base}/retreats/${r.slug}` })),
    ...instructors.map((i) => ({ url: `${base}/instructors/${i.slug}` })),
  ];
}
