import { buildMetadata } from "@/lib/seo";
import { AdminTopCities } from "@/components/admin/AdminTopCities";

export const metadata = buildMetadata({
  title: "Top Cities | apsara of india Admin",
  path: "/dashboard/top-cities",
  noIndex: true,
});

export default function Page() {
  return <AdminTopCities />;
}
