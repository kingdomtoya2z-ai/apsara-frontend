import { buildMetadata } from "@/lib/seo";
import { ProfileHub } from "@/components/dashboard/ProfileHub";

export const metadata = buildMetadata({
  title: "My Account | apsara of india",
  description: "Manage your apsara of india profile, ads and coin balance.",
  path: "/profile",
  noIndex: true,
});

/** /profile/[id] — the id is a deep-link target; the session owns the data. */
export default async function Page({ params }) {
  const { id } = await params;
  return <ProfileHub key={id} />;
}
