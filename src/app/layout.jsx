import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

import { SITE_NAME, SITE_URL, BRAND, DEFAULT_SEO } from "@/lib/site";
import {
  organizationSchema,
  webSiteSchema,
  JsonLd,
} from "@/lib/seo";

import { AuthProvider } from "@/context/AuthContext";
import { AGE_GATE_SCRIPT } from "@/components/layout/AgeGate";
import { Toaster } from "@/components/ui/Toaster";

/** Self-hosted via next/font — zero layout shift, no render-blocking request. */
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  preload: true,
});

/** Editorial serif used for headings and brand display text. */
const playfair = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-playfair",
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
  preload: true,
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_SEO.title,
    // Pages already carry the | apsara of india suffix, so no template here.
  },
  description: DEFAULT_SEO.description,
  keywords: DEFAULT_SEO.keywords,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "adult",
  formatDetection: { telephone: false },
  manifest: undefined,
  /*
   * Tab icons and the iOS home-screen icon are separate files, on purpose.
   *
   * Only the transparent ones may appear in a general `rel="icon"` list. The
   * apple-touch-icon is opaque white and MUST stay behind `rel="apple-touch-icon"`
   * alone: a browser picks the largest suitable candidate from the icon list, so
   * listing the opaque 180px file there made it win over the transparent 32px
   * one and the tab rendered as a white square. iOS reads only the apple link,
   * desktop browsers read only the icon list.
   *
   * Sizes are declared explicitly because the browser selects its source by the
   * `sizes` attribute and will happily paint a 16px file at 48px otherwise.
   */
  icons: {
    icon: [
      { url: BRAND.faviconIco, type: "image/x-icon", sizes: "16x16 32x32 48x48" },
      { url: BRAND.favicon16, type: "image/png", sizes: "16x16" },
      { url: BRAND.favicon32, type: "image/png", sizes: "32x32" },
      { url: BRAND.favicon48, type: "image/png", sizes: "48x48" },
      // Google picks a multiple of 48px for search results. 48 is the minimum;
      // 96/144 keep the mark sharp on high-DPI result pages.
      { url: BRAND.favicon96, type: "image/png", sizes: "96x96" },
      { url: BRAND.favicon144, type: "image/png", sizes: "144x144" },
    ],
    apple: [{ url: BRAND.appleTouchIcon, type: "image/png", sizes: "180x180" }],
    shortcut: [{ url: BRAND.faviconIco, type: "image/x-icon" }],
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
    url: SITE_URL,
    title: DEFAULT_SEO.title,
    description: DEFAULT_SEO.ogDescription,
    images: [
      {
        url: `${SITE_URL}${BRAND.ogImage}`,
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_SEO.title,
    description: DEFAULT_SEO.twitterDescription,
    images: [`${SITE_URL}${BRAND.ogImage}`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  other: {
    "content-language": "en-in",
    language: "en-in",
    rating: "adult",
  },
};

/** Warm the DNS/TLS connection to the image CDN before the browser needs it. */
export const viewport = {
  themeColor: "#17243a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }) {
  return (
    <html
      lang="en-IN"
      className={`${inter.variable} ${playfair.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Site-wide JSON-LD, rendered server-side. */}
        <JsonLd data={[organizationSchema(), webSiteSchema()]} />
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Age-gate visibility, decided before first paint so returning
            visitors never see the overlay flash. */}
        <script dangerouslySetInnerHTML={{ __html: AGE_GATE_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas antialiased">
        <AuthProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-[8px] focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-900"
          >
            Skip to content
          </a>
          {children}
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
