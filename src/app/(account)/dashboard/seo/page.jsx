import { buildMetadata } from "@/lib/seo";
import { AdminSeo } from "@/components/admin/AdminSeo";

export const metadata = buildMetadata({
  title: "SEO Management | apsara of india Admin",
  path: "/dashboard/seo",
  noIndex: true,
});

export default function Page() {
  return <AdminSeo />;
}
