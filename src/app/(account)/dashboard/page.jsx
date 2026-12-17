import { buildMetadata } from "@/lib/seo";
import { AdminOverview } from "@/components/admin/AdminOverview";

export const metadata = buildMetadata({
  title: "Overview | apsara of india Admin",
  path: "/dashboard",
  noIndex: true,
});

export default function Page() {
  return <AdminOverview />;
}
