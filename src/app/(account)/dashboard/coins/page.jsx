import { buildMetadata } from "@/lib/seo";
import { AdminCoinTransactions } from "@/components/admin/AdminCoinTransactions";

export const metadata = buildMetadata({
  title: "Coins added by admin | apsara of india Admin",
  path: "/dashboard/coins",
  noIndex: true,
});

export default function Page() {
  return <AdminCoinTransactions />;
}
