import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { searchProducts } from "@/lib/api";
import { withSlugs } from "@/lib/slug";
import { AdGrid } from "@/components/ads/AdCard";
import { AdGridSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/States";
import { LinkButton } from "@/components/ui/Button";

/**
 * Latest ads on the home page.
 *
 * Wrapped in Suspense so the hero and trust strip paint immediately while this
 * stream resolves — the React app blocked the whole page on a client fetch.
 */
export function LatestAds() {
  return (
    <Suspense fallback={<AdGridSkeleton count={8} />}>
      <LatestAdsInner />
    </Suspense>
  );
}

async function LatestAdsInner() {
  const { products } = await searchProducts({ page: 1, limit: 8 });
  const list = products.map(withSlugs).filter(Boolean);

  if (!list.length) {
    return (
      <EmptyState
        icon={SearchX}
        title="No ads published yet"
        description="Be the first to post a free ad in your city."
        action={
          <LinkButton href="/post-ad" size="md">
            Post Your Free Ad
          </LinkButton>
        }
      />
    );
  }

  return <AdGrid products={list} />;
}
