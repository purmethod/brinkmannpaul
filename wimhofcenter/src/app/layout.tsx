import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const serif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
});
// the Wim Hof Stiftung's own letters: a Garamond, in spaced capitals, like an engraved name
// only the foundation's name is set in it: plain Latin capitals, one weight
const noble = Cormorant_Garamond({
  variable: "--font-cormorant",
  weight: "600",
  subsets: ["latin"],
  display: "swap",
});
const sans = Geist({ variable: "--font-geist", subsets: ["latin", "latin-ext"], display: "swap" });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name} · Śnieżka, Poland`, template: `%s · ${site.name}` },
  description: site.description,
  // each page names its own address on wimhofcenter.com as the one to index (not a vercel.app copy)
  alternates: { canonical: "./" },
  openGraph: { siteName: `${site.name} · ${site.foundation}`, type: "website", description: site.description },
  publisher: site.foundation,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${serif.variable} ${noble.variable} ${sans.variable} ${mono.variable} antialiased`}>
      <head>
        {/* reveals only hide content when JavaScript runs */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-svh flex-col bg-paper text-ink">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: site.name,
            url: siteUrl(),
            logo: `${siteUrl()}/apple-icon.png`,
            email: site.contactEmail,
            description: site.description,
            address: { "@type": "PostalAddress", addressCountry: "PL" },
            parentOrganization: { "@type": "Organization", name: site.foundation },
          }}
        />
      </body>
    </html>
  );
}
