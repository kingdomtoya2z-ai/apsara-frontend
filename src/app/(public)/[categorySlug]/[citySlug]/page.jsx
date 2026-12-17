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


/** /[categorySlug]/[citySlug] — e.g. /call-girls/delhi */
export async function generateMetadata({ params }) {
  const { categorySlug, citySlug } = await params;
  return listingMetadata({ categorySlug, citySlug });
}

export default async function CategoryCityPage({ params, searchParams }) {
  const { categorySlug, citySlug } = await params;
  assertCategory(categorySlug);

  return (
    <AdListingPage
      categorySlug={categorySlug}
      citySlug={citySlug}
      searchParams={await searchParams}
    />
  );
}
