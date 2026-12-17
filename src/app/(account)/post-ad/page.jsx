import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { PostAdClient } from "@/components/forms/PostAdClient";

export const metadata = buildMetadata({
  title: "Post a Free Ad | apsara of india",
  description:
    "Post a free classified ad on apsara of india. Add photos, choose your city and connect directly with interested people.",
  path: "/post-ad",
  noIndex: true,
});

export default function PostAdPage() {
  return (
    // memberOnly: admins work from the admin panel, so posting an ad is not
    // offered to them. They are redirected to /dashboard.
    <RequireAuth memberOnly>
      <Suspense fallback={<div className="container-page py-14" />}>
        <PostAdClient />
      </Suspense>
    </RequireAuth>
  );
}
