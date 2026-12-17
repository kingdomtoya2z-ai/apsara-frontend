/**
 * Categories. The three values are fixed by the backend, which maps the slug
 * to its database label inside /api/v1/product/search and /api/v1/product/add.
 */
export const CATEGORIES = [
  {
    slug: "call-girls",
    name: "Call Girls",
    dbValue: "Call Girls",
    image: "/cat3.webp",
    heading: "Call Girls & Companions",
    blurb:
      "Browse companion, dating and social classifieds to find independent profiles near you.",
  },
  {
    slug: "massage",
    name: "Massage",
    dbValue: "Massage",
    image: "/cat2.webp",
    heading: "Massage & Wellness",
    blurb:
      "Relaxing massage and wellness listings from local professionals near you.",
  },
  {
    slug: "couple-friendly",
    name: "Couple Friendly",
    dbValue: "Couple Friendly",
    image: "/cat3.webp",
    heading: "Couple Friendly & Social",
    blurb:
      "Reliable social classifieds for couples and people seeking company nearby.",
  },
];

/**
 * Categories the site offers.
 *
 * The site is presented as a Call Girls directory. Massage and Couple Friendly
 * stay in `CATEGORIES` - and therefore stay routable, resolvable by
 * `getCategory()` and able to display their existing ads - but they are not
 * offered as a choice in navigation, filters, the ad form or the sitemap. Old
 * links and live ads in those categories keep working.
 */
export const PUBLIC_CATEGORIES = CATEGORIES.filter(
  (c) => c.slug === "call-girls",
);

const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

/** Exact slug match. Returns null for anything the backend does not know. */
export function getCategory(slug) {
  if (!slug) return null;
  return CATEGORY_BY_SLUG.get(String(slug).toLowerCase()) || null;
}

export function isCategorySlug(slug) {
  return Boolean(getCategory(slug));
}

export function categoryName(slug) {
  return getCategory(slug)?.name || "";
}

/**
 * The DB label for a product's `category` field. The React app normalised
 * both "Escort" and "Call Girls" to the call-girls slug, so we keep that.
 */
export function categorySlugFromDb(dbValue) {
  const value = String(dbValue || "").trim().toLowerCase();
  if (!value) return "call-girls";
  if (value === "escort" || value === "call girls" || value === "call-girls") {
    return "call-girls";
  }
  if (value === "massage") return "massage";
  if (value === "couple friendly" || value === "couple-friendly") {
    return "couple-friendly";
  }
  return value.replace(/\s+/g, "-").replace(/[^\w-]/g, "");
}
