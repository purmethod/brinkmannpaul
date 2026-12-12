import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/me", "/login", "/account", "/auth", "/lang"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
