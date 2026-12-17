import { notFound } from "next/navigation";
import { getCategory } from "@/lib/categories";
import {
  AdDetailPage,
  generateMetadata as adMetadata,
} from "@/components/ads/AdDetail";

export const revalidate = 300;
export { adMetadata as generateMetadata };

/** /[categorySlug]/[citySlug]/[locationSlug]/details/[productId] */
export default async function Page({ params }) {
  const { categorySlug } = await params;
  if (!getCategory(categorySlug)) notFound();
  return <AdDetailPage params={params} />;
}
