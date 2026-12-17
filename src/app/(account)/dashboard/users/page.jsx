import { buildMetadata } from "@/lib/seo";
import { AdminUsers } from "@/components/admin/AdminUsers";

export const metadata = buildMetadata({
  title: "Users | apsara of india Admin",
  path: "/dashboard/users",
  noIndex: true,
});

export default function Page() {
  return <AdminUsers />;
}
