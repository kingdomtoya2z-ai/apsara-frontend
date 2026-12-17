import { buildMetadata } from "@/lib/seo";
import { MyDashboardClient } from "@/components/dashboard/MyDashboardClient";

export const metadata = buildMetadata({
  title: "My Dashboard | apsara of india",
  description: "Manage your apsara of india advertisements.",
  path: "/my-dashboard",
  noIndex: true,
});

export default function Page() {
  return <MyDashboardClient />;
}
