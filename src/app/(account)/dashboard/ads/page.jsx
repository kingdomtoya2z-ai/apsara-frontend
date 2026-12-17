import { buildMetadata } from "@/lib/seo";
import { AdminAds } from "@/components/admin/AdminAds";

export const metadata = buildMetadata({
  title: "Manage Ads | apsara of india Admin",
  path: "/dashboard/ads",
  noIndex: true,
});

export default function Page() {
  return <AdminAds />;
}
