import { buildMetadata } from "@/lib/seo";
import { AdminSettings } from "@/components/admin/AdminSettings";

export const metadata = buildMetadata({
  title: "Settings | apsara of india Admin",
  path: "/dashboard/settings",
  noIndex: true,
});

export default function Page() {
  return <AdminSettings />;
}
