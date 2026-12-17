import { buildMetadata } from "@/lib/seo";
import { AdminLocations } from "@/components/admin/AdminLocations";

export const metadata = buildMetadata({
  title: "States & Cities | apsara of india Admin",
  path: "/dashboard/locations",
  noIndex: true,
});

export default function Page() {
  return <AdminLocations />;
}
