import type { Metadata, Viewport } from "next";
import { Amiri, Barlow, Cormorant_Garamond, Fira_Sans, Geist_Mono, Noto_Sans_Arabic } from "next/font/google";
import { Zoom } from "@/components/zoom";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/env";
import { getMessages } from "@/i18n/server";
import { fill } from "@/i18n/fill";
import { getPlaces } from "@/lib/queries";
import { DIR, LANG_TAG } from "@/i18n/locales";
import { WordsProvider } from "@/i18n/words";
import "./globals.css";

// Which letters are fetched ahead (preload): only the ones every page draws at once, Barlow and the foundation's
// Garamond in plain Latin. Everything else (Polish letters, Cyrillic, Arabic, italics, the mono) is in the
// stylesheet too and comes by itself the moment a page draws such a letter (unicode-range). Fetching all of it
// ahead cost every visitor 279 KB in 19 files; the home page in English draws with 7 of them.
//
// close to the DIN of wimhofmethod.com: plain, upright, made for signs
const barlow = Barlow({
  variable: "--font-barlow",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});
// the titles of papers in their own words (/science)
const barlowItalic = Barlow({ variable: "--font-barlow-italic", weight: "400", style: "italic", subsets: ["latin"], preload: false, display: "swap" });
// the Hof Stiftung's own letters: a Garamond, in spaced capitals, like an engraved name
// only the foundation's name is set in it: plain Latin capitals, one weight
const noble = Cormorant_Garamond({
  variable: "--font-cormorant",
  weight: "600",
  subsets: ["latin"],
  display: "swap",
});
// Barlow has no Cyrillic and no Arabic: these take over for those letters only (unicode-range),
// so a page in English never loads them
// Fira Sans: a sign-like grotesk as Barlow is, a touch narrower, so long Russian words still fit a hexagon
const cyrillic = Fira_Sans({
  variable: "--font-cyrillic",
  weight: ["400", "500", "600", "700"],
  subsets: ["cyrillic"],
  preload: false,
  display: "swap",
});
const arabic = Noto_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], preload: false, display: "swap" });
// the foundation's name in Arabic: a classical Naskh, as the Garamond is to Latin
const arabicNoble = Amiri({ variable: "--font-amiri", weight: "700", subsets: ["arabic"], preload: false, display: "swap" });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false, display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const [{ locale, t }, places] = await Promise.all([getMessages(), getPlaces()]);
  const description = fill(t.description, { places }, locale);
  return {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name} · Śnieżka, Poland`, template: `%s · ${site.name}` },
  description,
  // each page names its own address on wimhofcenter.com as the one to index (not a vercel.app copy)
  alternates: { canonical: "./" },
  openGraph: { siteName: `${site.name} · ${t.foundation}`, type: "website", description },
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
  const [{ locale, t }, places] = await Promise.all([getMessages(), getPlaces()]);
  return (
    <html
      lang={LANG_TAG[locale]}
      dir={DIR[locale]}
      suppressHydrationWarning
      className={`${barlow.variable} ${barlowItalic.variable} ${noble.variable} ${mono.variable} ${cyrillic.variable} ${arabic.variable} ${arabicNoble.variable} antialiased`}
    >
      <head>
        {/* reveals only hide content when JavaScript runs */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-svh flex-col bg-paper text-ink">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-sun focus:px-4 focus:py-2 focus:text-ink">
          {t.skip}
        </a>
        <WordsProvider words={{ ui: t.ui, said: locale === "en" ? undefined : t.said }}>
          <SiteHeader locale={locale} t={{ nav: t.nav, menu: t.menu, language: t.language, place: t.place, foundation: t.foundation }} />
          <main id="main" className="flex-1">{children}</main>
          <SiteFooter t={t} places={places} locale={locale} />
          <Zoom close={t.sheet.close} />
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "Organization",
              name: site.name,
              url: siteUrl(),
              logo: `${siteUrl()}/apple-icon.png`,
              email: site.contactEmail,
              description: fill(site.description, { places }),
              address: { "@type": "PostalAddress", addressCountry: "PL" },
              parentOrganization: { "@type": "Organization", name: t.foundation, legalName: site.foundation },
            }}
          />
        </WordsProvider>
      </body>
    </html>
  );
}
