import type { Metadata, Viewport } from "next";
import { Barlow, Cormorant_Garamond, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/env";
import { getMessages } from "@/i18n/server";
import { LANG_TAG } from "@/i18n/locales";
import "./globals.css";

// close to the DIN of wimhofmethod.com: plain, upright, made for signs
const barlow = Barlow({
  variable: "--font-barlow",
  weight: ["400", "500", "600", "700"],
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
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name} · Śnieżka, Poland`, template: `%s · ${site.name}` },
  description: t.description,
  // each page names its own address on wimhofcenter.com as the one to index (not a vercel.app copy)
  alternates: { canonical: "./" },
  openGraph: { siteName: `${site.name} · ${t.foundation}`, type: "website", description: t.description },
  publisher: t.foundation,
  formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#003846",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getMessages();
  return (
    <html lang={LANG_TAG[locale]} suppressHydrationWarning className={`${barlow.variable} ${noble.variable} ${mono.variable} antialiased`}>
      <head>
        {/* reveals only hide content when JavaScript runs */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-svh flex-col bg-paper text-ink">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-sun focus:px-4 focus:py-2 focus:text-ink">
          {t.skip}
        </a>
        <SiteHeader locale={locale} t={{ nav: t.nav, menu: t.menu, language: t.language, place: t.place, foundation: t.foundation }} />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter t={t} />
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
            parentOrganization: { "@type": "Organization", name: t.foundation, legalName: site.foundation },
          }}
        />
      </body>
    </html>
  );
}
