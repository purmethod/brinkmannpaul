import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

/** The house's WhatsApp group (Paul, 19 Dec 2026): wimhofcenter.com/whatsapp leads straight into it, in any spelling. */
const WHATSAPP_GROUP = "https://chat.whatsapp.com/FLo7nXCiOr2I4cUNWo46kM";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    // not permanent: a new group link takes effect at once, no browser keeps the old one
    return [{ source: "/whatsapp", destination: WHATSAPP_GROUP, permanent: false }];
  },
  experimental: {
    // certificates and portraits go through server actions; Vercel accepts 4.5 MB per request
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/(admin|dashboard|me|login|account)(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
