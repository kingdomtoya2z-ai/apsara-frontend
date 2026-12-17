import { PUBLIC_CATEGORIES, categorySlugFromDb } from "@/lib/categories";
import { SITE_URL } from "@/lib/site";
import { getProductIndex } from "@/lib/api";
import { slugify, withSlugs } from "@/lib/slug";

export const revalidate = 3600;

/**
 * Sitemap, built from the live catalogue and refreshed hourly.
 *
 * The React app shipped static XML that a build script copied off the backend,
 * plus Vercel rewrites proxying /sitemap*.xml to the backend - so it went stale
 * the moment an ad or a city changed.
 *
 * The important decision here is that listing pages are derived from the ads
 * that actually exist, not from the full city taxonomy. The taxonomy has 225
 * cities, and the site only offers one category, so enumerating the cross
 * product produced URLs that are guaranteed to be empty - a quarter of the
 * sitemap spent on pages with nothing on them, which is exactly what a
 * thin-content penalty is for. Only combinations with at least one live ad are
 * emitted, and the same set drives the area pages, so every URL in here is a
 * page with content on it.
 */

/** Never in the sitemap: noindex, or nothing a crawler should spend time on. */
const STATIC_PATHS = [
  { path: "", priority: 1.0, changefreq: "daily" },
  { path: "/call-girls", priority: 0.9, changefreq: "daily" },
  { path: "/about", priority: 0.5, changefreq: "monthly" },
  { path: "/contact", priority: 0.5, changefreq: "monthly" },
  { path: "/terms", priority: 0.3, changefreq: "yearly" },
  { path: "/privacy-policy", priority: 0.3, changefreq: "yearly" },
];

/** Massage, Couple Friendly and Safety are intentionally not indexed. */
const PUBLIC_CATEGORY_SLUGS = new Set(PUBLIC_CATEGORIES.map((c) => c.slug));

export default async function sitemap() {
  const { all: products = [] } = await getProductIndex().catch(() => ({ all: [] }));

  const now = new Date();
  const entries = [];

  for (const p of STATIC_PATHS) {
    entries.push({
      url: `${SITE_URL}${p.path}`,
      lastModified: now,
      changeFrequency: p.changefreq,
      priority: p.priority,
    });
  }

  /*
   * Derive the listing surface from the ads themselves.
   *
   * `category x city` is accumulated in one pass over the catalogue, so a page
   * only exists because something is listed under it. Also normalises the
   * category through `categorySlugFromDb`, because the stored value is the
   * database label ("Call Girls", "Escort") while the URL uses the slug -
   * skipping that produced dead category URLs.
   *
   * Keyed by `category/city`, which is what makes "each city indexed once" true:
   * a city listed under several categories still occupies one entry per
   * category, and never two entries for the same pair however many ads it has.
   */
  const cityPages = new Map(); // "cat/city" -> { categorySlug, citySlug, lastModified }

  for (const raw of products) {
    const ad = withSlugs(raw);
    if (!ad) continue;

    const categorySlug = ad.categorySlug || categorySlugFromDb(ad.category);
    const citySlug = ad.citySlug;
    if (!categorySlug || !citySlug) continue;

    // Hidden categories stay reachable, but are not offered to search engines.
    if (!PUBLIC_CATEGORY_SLUGS.has(categorySlug)) continue;

    const touched = new Date(ad.updatedAt || ad.createdAt || now);

    const cityKey = `${categorySlug}/${citySlug}`;
    const existing = cityPages.get(cityKey);
    if (!existing || touched > existing.lastModified) {
      cityPages.set(cityKey, { categorySlug, citySlug, lastModified: touched });
    }
  }

  for (const { categorySlug, citySlug, lastModified } of cityPages.values()) {
    entries.push({
      url: `${SITE_URL}/${categorySlug}/${citySlug}`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  /*
   * Deliberately no area pages, and no ad profiles.
   *
   * Both were removed for the same reason: neither is an index target, and a
   * sitemap is a list of what to index.
   *
   *   - Ad profiles churn with the catalogue, so an index full of them is mostly
   *     stale results. This used to emit all ~900 of them with their photo.
   *   - An area page is one locality inside a city that already has its own page.
   *     Indexing both splits the city's relevance across thin pages that mostly
   *     carry a handful of ads, and the city page is the one that should rank for
   *     "call girls in <city>".
   *
   * Both also send `noindex` and redirect crawlers to their city page in
   * src/middleware.js, so listing them here would contradict that.
   *
   * Neither is orphaned: ads are linked from the listings, and area pages are
   * linked from the city page and from every ad that sits in one.
   */

  return entries;
}
