import { AdListingPage } from "@/components/ads/AdListing";
import {
  listingMetadata,
  assertCategory,
} from "@/components/ads/listingMetadata";

/*
 * Note on caching: these routes read `searchParams`, which opts them into
 * dynamic rendering, so `revalidate` does not apply to the page shell. The
 * expensive work is still cached - every backend call goes through
 * src/lib/api.js, whose fetch cache applies the budgets in REVALIDATE
 * (search 2m, states 24h, ads 5m, seo/banner 1h/5m). That is what keeps the
 * page fast; a cold backend response is paid once per window, not per request.
 */


/** /[categorySlug]/[citySlug]/[locationSlug] — e.g. /call-girls/delhi/bawana */
export async function generateMetadata({ params }) {
  const { categorySlug, citySlug, locationSlug } = await params;
  return listingMetadata({ categorySlug, citySlug, locationSlug });
}

export default async function LocationPage({ params, searchParams }) {
  const { categorySlug, citySlug, locationSlug } = await params;
  assertCategory(categorySlug);

  return (
    <AdListingPage
      categorySlug={categorySlug}
      citySlug={citySlug}
      locationSlug={locationSlug}
      searchParams={await searchParams}
    />
  );
}
