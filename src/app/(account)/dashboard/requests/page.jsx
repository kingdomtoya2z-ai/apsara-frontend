import { buildMetadata } from "@/lib/seo";
import { AdminRequests } from "@/components/admin/AdminRequests";

export const metadata = buildMetadata({
  title: "Ad Requests | apsara of india Admin",
  path: "/dashboard/requests",
  noIndex: true,
});

export default function Page() {
  return <AdminRequests />;
}
