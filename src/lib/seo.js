import { SITE_URL, SITE_NAME, BRAND, CONTACT, DEFAULT_SEO } from "./site";
import { maxImagesFor } from "./adRules";

/**
 * Metadata + JSON-LD builders.
 *
 * The React app mutated <head> from useEffect (crawlers that did not execute
 * JS saw index.html defaults on every page). Here every tag is rendered on the
 * server, so bots and link unfurlers get correct data on the first byte.
 */

function absUrl(path = "/") {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Build a Next.js metadata object.
 * @param {object} o
 * @param {string} o.title
 * @param {string} o.description
 * @param {string} [o.keywords]
 * @param {string} o.path            canonical path, e.g. "/call-girls/delhi"
 * @param {string} [o.image]         absolute or root-relative image
 * @param {boolean} [o.noIndex]      dashboard / auth / 404 pages
 * @param {"website"|"article"|"profile"} [o.type]
 * @param {string} [o.publishedTime]
 */
export function buildMetadata({
  title,
  description = DEFAULT_SEO.description,
  keywords = DEFAULT_SEO.keywords,
  path = "/",
  image = BRAND.ogImage,
  noIndex = false,
  type = "website",
  publishedTime,
  modifiedTime,
} = {}) {
  const url = absUrl(path);
  const imageUrl = absUrl(image || BRAND.ogImage);
  const resolvedTitle = title || DEFAULT_SEO.title;

  return {
    title: resolvedTitle,
    description,
    keywords,
    alternates: {
      canonical: url,
      languages: { "en-IN": url },
    },
    robots: noIndex
      ? { index: false, follow: false, nocache: true }
      : {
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
    openGraph: {
      type,
      url,
      siteName: SITE_NAME,
      title: resolvedTitle,
      description,
      locale: "en_IN",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: resolvedTitle }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedTitle,
      description,
      images: [imageUrl],
    },
    other: {
      // Kept from the React app's index.html.
      "content-language": "en-in",
      language: "en-in",
      rating: "adult",
    },
  };
}

/* ------------------------------------------------------------------ *
 * JSON-LD
 * ------------------------------------------------------------------ */

function ld(graph) {
  return JSON.stringify(graph);
}

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    alternateName: "apsara of india",
    url: SITE_URL,
    /*
     * The Organization logo is a schema.org image, not a tab icon. It was
     * pointing at the 512 square icon file, which is below the 112px minimum
     * Google documents for a schema logo once scaled, and was a 404 before that.
     * The 1200x630 card is the size actually recommended.
     */
    logo: absUrl(BRAND.ogImage),
    description:
      "apsara of india — India's premium dating and social classifieds directory.",
    foundingDate: "2024",
    areaServed: { "@type": "Country", name: CONTACT.country },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: CONTACT.supportEmail,
        availableLanguage: ["en", "hi"],
      },
      {
        "@type": "ContactPoint",
        contactType: "sales",
        email: CONTACT.infoEmail,
        telephone: `+${CONTACT.salesWhatsapp}`,
        contactOption: "TollFree",
        areaServed: "IN",
      },
    ],
  };
}

export function webSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "en-IN",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/call-girls?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbSchema(items) {
  if (!items?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      ...(item.url ? { item: absUrl(item.url) } : {}),
    })),
  };
}

export function collectionPageSchema({ name, description, url, numberOfItems = 0 }) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: absUrl(url),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems,
    },
  };
}

export function localBusinessSchema({ name, city, state, category }) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: name || `${category || "Listings"} in ${city || "India"}`,
    description: `Browse ${category || "listings"} and social classifieds in ${city || "India"} on apsara of india.`,
    address: {
      "@type": "PostalAddress",
      addressLocality: city || undefined,
      addressRegion: state || undefined,
      addressCountry: CONTACT.countryCode,
    },
    url: SITE_URL,
    priceRange: "$$",
    areaServed: { "@type": "City", name: city || undefined },
  };
}

/** Ad detail page. Uses Service + Person so the profile is eligible for rich results. */
export function serviceSchema({ product, url, categoryName, city, state }) {
  if (!product) return null;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: product.title,
    description: product.about?.substring(0, 300) || undefined,
    serviceType: categoryName || product.category,
    url: absUrl(url),
    provider: {
      "@type": "Person",
      name: product.title,
    },
    areaServed: { "@type": "City", name: city || product.city },
    areaServedState: state || product.state ? { "@type": "State", name: state || product.state } : undefined,
    availableAtOrFrom: {
      "@type": "Place",
      name: [product.location, product.city, product.state].filter(Boolean).join(", "),
    },
  };
  /**
   * Free ads have no photo, so none is declared. Reading productImg directly
   * would otherwise keep a free ad's picture published in the JSON-LD, which is
   * readable by anyone and is what a search engine may pull as the result image,
   * even though the gallery itself is suppressed.
   */
  const img = maxImagesFor(product.adType) > 0 ? product.productImg?.[0]?.url : null;
  if (img) schema.image = absUrl(img);
  return schema;
}

export function faqSchema(faqs) {
  if (!faqs?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function itemListSchema({ items, name }) {
  if (!items?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absUrl(item.url),
      name: item.name,
    })),
  };
}

/** Emits one <script type="application/ld+json">. Null schemas are dropped. */
export function JsonLd({ data }) {
  const nodes = (Array.isArray(data) ? data : [data]).filter(Boolean);
  if (!nodes.length) return null;
  return (
    <script
      type="application/ld+json"
      // Schema payloads are built from our own server data, never user HTML.
      dangerouslySetInnerHTML={{ __html: ld(nodes) }}
    />
  );
}
