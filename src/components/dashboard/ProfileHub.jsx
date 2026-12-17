"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardShell, memberNav } from "@/components/dashboard/DashboardShell";
import { ProfileEditor } from "@/components/dashboard/ProfileEditor";
import { CoinsManager } from "@/components/dashboard/CoinsManager";
import { MyAdsManager } from "@/components/dashboard/MyAdsManager";
import { AdForm } from "@/components/forms/AdForm";
import { Tabs } from "@/components/ui/Tabs";
import { useAuth } from "@/context/AuthContext";
import { DeleteAccountPanel } from "@/components/dashboard/DeleteAccountPanel";
import { VerifyEmailGate } from "@/components/auth/VerifyEmailGate";
import { ACCOUNT_SECTIONS, DEFAULT_SECTION } from "@/lib/account";

/**
 * Member hub: profile, ads, coins, post an ad, settings.
 *
 * The tab strip is built from ACCOUNT_SECTIONS - the same list the sidebar uses
 * - so the two can never fall out of sync.
 */
export function ProfileHub() {
  return (
    <RequireAuth>
      <Suspense fallback={<HubSkeleton />}>
        <ProfileHubInner />
      </Suspense>
    </RequireAuth>
  );
}

function ProfileHubInner() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAdmin } = useAuth();

  /**
   * The URL is the single source of truth for which section is open.
   *
   * It used to be `useState(params.get("tab"))`, which only reads the query
   * string on the FIRST render. Clicking a sidebar link changes the URL, but the
   * component does not remount, so the state kept the old value and the drawer
   * looked dead. Deriving from the URL on every render makes the sidebar, the
   * tab strip and a pasted link all agree.
   */
  const requested = params.get("tab") || DEFAULT_SECTION;

  // The backend rejects ads from accounts with no phone number, so send the
  // user to the profile section where they can add one.
  const canPostAds = Boolean(user?.phoneNo);
  const tab =
    requested === "postAds" && user && !canPostAds ? "profile" : requested;

  const setTab = (next) => {
    const qs = new URLSearchParams(params.toString());
    qs.set("tab", next);
    // push, not replaceState: the back button should walk the sections.
    router.push(`${pathname}?${qs.toString()}`);
  };

  // Admins have no Post an ad panel - `RequireAuth memberOnly` redirects them
  // away from /post-ad - so the tab is dropped rather than shown as a tab that
  // lands on a redirect.
  const tabs = ACCOUNT_SECTIONS.filter(
    (s) => !(isAdmin && s.id === "postAds"),
  ).map((s) => ({ value: s.tab, label: s.label }));

  return (
    <DashboardShell
      nav={memberNav(user)}
      title="My account"
      description="Manage your profile, ads and coins."
    >
      <Tabs
        variant="pill"
        tabs={tabs}
        value={tab}
        onChange={setTab}
        ariaLabel="Account sections"
      />

      {/* A visitor who deep-linked to Post ad without a phone number lands on
          Profile; say so instead of silently showing the wrong screen. */}
      {requested === "postAds" && !canPostAds ? (
        <p className="mt-4 flex items-start gap-2 rounded-[14px] border border-warning/40 bg-warning-soft px-4 py-3 text-[13px] leading-relaxed text-amber-800">
          <span aria-hidden="true">●</span>
          Add a phone number to your profile before posting an ad.
        </p>
      ) : null}

      <div className="mt-6">
        {tab === "profile" ? <ProfileEditor /> : null}

        {tab === "ads" ? <MyAdsManager /> : null}

        {tab === "coins" ? <CoinsManager /> : null}

        {tab === "postAds" ? (
          user && !user.isVerified ? (
            <VerifyEmailGate />
          ) : (
            <AdForm
              defaultState={user?.state || ""}
              defaultCity={user?.city || ""}
            />
          )
        ) : null}

        {tab === "settings" ? <DeleteAccountPanel /> : null}
      </div>
    </DashboardShell>
  );
}

function HubSkeleton() {
  return (
    <div className="min-h-screen bg-canvas lg:pl-[17.5rem]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="skeleton h-9 w-56" />
        <div className="skeleton mt-6 h-12 w-full max-w-xl rounded-[14px]" />
        <div className="skeleton mt-6 h-64 w-full rounded-[18px]" />
      </div>
    </div>
  );
}
