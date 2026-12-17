"use client";

import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardShell, memberNav } from "@/components/dashboard/DashboardShell";
import { MyAdsManager } from "@/components/dashboard/MyAdsManager";
import { useAuth } from "@/context/AuthContext";
import { RowsSkeleton } from "@/components/ui/Skeleton";

/**
 * /my-dashboard — the flat ad-management view the React app exposed here.
 * Same endpoint, same status buckets, but a consistent list layout.
 *
 * The shell reads `useSearchParams()` so the sidebar can tell "My profile" from
 * "My ads", which differ only by ?tab. That hook opts a statically-rendered
 * page into needing a Suspense boundary, so the interactive part is split out
 * and the skeleton is the fallback.
 */
export function MyDashboardClient() {
  return (
    <RequireAuth memberOnly>
      <Suspense fallback={<RowsSkeleton rows={5} />}>
        <MyDashboardInner />
      </Suspense>
    </RequireAuth>
  );
}

function MyDashboardInner() {
  const { user } = useAuth();

  return (
    <DashboardShell
      nav={memberNav(user)}
      title="My dashboard"
      description={
        user?.firstName
          ? `Welcome, ${user.firstName}. Manage your advertisements here.`
          : "Manage your advertisements here."
      }
    >
      <MyAdsManager />
    </DashboardShell>
  );
}
