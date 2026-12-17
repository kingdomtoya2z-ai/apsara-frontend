import { notFound } from "next/navigation";
import { getCategory } from "@/lib/categories";
import {
  getStateForCity,
  getSeoRecord,
  searchProducts,
} from "@/lib/api";
import { titleCaseFromSlug } from "@/lib/slug";
import { buildMetadata } from "@/lib/seo";
import { AdListingPage } from "@/components/ads/AdListing";

/**
 * Shared metadata for every listing route.
 *
 * The React app built title/description/canonical in a useEffect, so crawlers
 * only ever saw the homepage defaults. Here it is resolved on the server, with
 * the admin's /api/v1/seo record taking priority over generated copy.
 */
export async function listingMetadata({ categorySlug, citySlug, locationSlug }) {
  const category = getCategory(categorySlug);
  if (!category) {
    return buildMetadata({
      title: "Page not found | apsara of india",
      description: "This category does not exist.",
      path: `/${categorySlug}`,
      noIndex: true,
    });
  }

  const cityName = citySlug ? titleCaseFromSlug(citySlug) : "";
  const locationName = locationSlug ? titleCaseFromSlug(locationSlug) : "";
  const stateName = cityName ? await getStateForCity(cityName) : "";

  const [seo, products] = await Promise.all([
    getSeoRecord({
      category: category.slug,
      state: stateName,
      city: cityName,
      location: locationName,
    }).catch(() => null),
    searchProducts({
      category: category.slug,
      city: citySlug || "",
      location: locationSlug || "",
      page: 1,
      limit: 1,
    }).catch(() => ({ total: 0 })),
  ]);

  const where = locationName
    ? `${locationName}, ${cityName}`
    : cityName || "India";

  const title =
    seo?.title ||
    (cityName
      ? `${category.name} in ${cityName} | apsara of india`
      : `${category.heading} | apsara of india`);

  const description =
    seo?.description ||
    (cityName
      ? `Browse ${category.name.toLowerCase()} in ${cityName}. Real profiles with photos and direct WhatsApp, Telegram and call contact. Post your own ad free on apsara of india.`
      : `Find ${category.name.toLowerCase()} across all major Indian cities on apsara of india. Post free classified ads with photos and connect directly.`);

  const keywords =
    seo?.keywords ||
    [category.name, cityName, stateName, locationName, "dating", "companionship"]
      .filter(Boolean)
      .join(", ");

  const path = `/${category.slug}${citySlug ? `/${citySlug}` : ""}${
    locationSlug ? `/${locationSlug}` : ""
  }`;

  /**
   * An area page is not an index target - only city pages are. So an area page
   * declares its CITY as the canonical version and sends `noindex`, matching the
   * crawler redirect in src/middleware.js. The page still renders for a human who
   * followed a link; only its indexing is withdrawn.
   *
   * The separate `total === 0` rule stays for city pages: a listing with nothing
   * in it is thin content, which is a reason to drop it whatever the page type.
   */
  const isAreaPage = Boolean(locationSlug);
  const isEmptyListing = products.total === 0 && Boolean(cityName || locationName);
  const cityPath = `/${category.slug}${citySlug ? `/${citySlug}` : ""}`;

  return buildMetadata({
    title,
    description,
    keywords,
    path: isAreaPage ? cityPath : path,
    noIndex: isAreaPage || isEmptyListing,
  });
}

export function assertCategory(categorySlug) {
  if (!getCategory(categorySlug)) notFound();
}
