import { buildMetadata } from "@/lib/seo";
import { AdminBannersPage } from "@/components/admin/AdminBannersPage";

export const metadata = buildMetadata({
  title: "Banners | apsara of india Admin",
  path: "/dashboard/banners",
  noIndex: true,
});

export default function Page() {
  return <AdminBannersPage />;
}
