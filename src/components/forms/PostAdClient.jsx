"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAuth, authFetch } from "@/context/AuthContext";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { isExpiredAd } from "@/lib/adRules";
import { AdForm } from "@/components/forms/AdForm";
import { VerifyEmailGate } from "@/components/auth/VerifyEmailGate";

/**
 * /post-ad — create a new ad.
 * `?edit=<id>` turns the same screen into the edit form, which is how
 * "Edit" works from My Ads (no second, near-duplicate form to maintain).
 * `?renew=<id>` opens the same form in renewal mode: only Golden/Premium are
 * offered and the backend puts the ad live immediately.
 */
export function PostAdClient() {
  const params = useSearchParams();
  const editId = params.get("edit");
  const renewId = params.get("renew");
  const { user } = useAuth();

  /*
   * Only verified accounts can publish. Editing or renewing an existing ad is
   * not creating one, so those paths stay open. The backend enforces the same
   * rule - this is the readable explanation instead of a form that cannot
   * submit.
   */
  if (user && !user.isVerified && !editId && !renewId) {
    return (
      <div className="container-page py-14">
        <VerifyEmailGate />
      </div>
    );
  }

  // The backend rejects ads from accounts with no phone number.
  if (user && !user.phoneNo) {
    return (
      <div className="container-page py-14">
        <div className="surface mx-auto max-w-lg p-8 text-center">
          <h1 className="text-[20px] font-extrabold text-ink-900">
            Add your phone number first
          </h1>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-ink-500">
            We need a phone number on your account before you can publish an
            ad. Add it in your profile and try again.
          </p>
          <a
            href={`/profile/${user._id}?tab=profile`}
            className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-brand-500 px-6 text-sm font-semibold text-ink-900 transition-colors hover:bg-brand-400"
          >
            Go to my profile
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
            Advertisement panel
          </p>
          <h1 className="mt-2 text-[28px] font-extrabold leading-tight text-ink-900 sm:text-[32px]">
            {renewId
              ? "Renew advertisement"
              : editId
                ? "Edit advertisement"
                : "Post your free ad"}
          </h1>
          <p className="mt-2 text-[15px] text-ink-500">
            {renewId
              ? "Choose Golden or Premium to put this ad back on the site."
              : "Get noticed. Connect instantly. Free listings are reviewed within a few hours."}
          </p>
        </header>

        {renewId ? (
          <EditLoader id={renewId} renewMode />
        ) : editId ? (
          <EditLoader id={editId} />
        ) : (
          <AdForm
            defaultState={user?.state || ""}
            defaultCity={user?.city || ""}
            onSaved={() => toast.success("Ad submitted for review.")}
          />
        )}
      </div>
    </div>
  );
}

/** Loads the ad being edited or renewed, then hands it to the shared form. */
function EditLoader({ id, renewMode = false }) {
  const [ad, setAd] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await authFetch(API_ENDPOINTS.MY_ADS);
        if (cancelled) return;
        const list = data?.products || data?.data || data?.ads || [];
        const found = list.find((a) => String(a._id) === String(id));
        if (found) setAd(found);
        else setFailed(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (failed) {
    return (
      <div className="surface p-8 text-center">
        <h2 className="text-[17px] font-bold text-ink-900">
          We couldn&apos;t load that ad
        </h2>
        <p className="mt-2 text-[14px] text-ink-500">
          It may have been deleted. Head to My Ads to see your listings.
        </p>
        <Link
          href="/my-dashboard"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-[10px] bg-brand-500 px-6 text-sm font-semibold text-ink-900"
        >
          Go to My Ads
        </Link>
      </div>
    );
  }

  if (!ad) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading ad">
        <div className="skeleton h-14 w-full rounded-[12px]" />
        <div className="skeleton h-64 w-full rounded-[14px]" />
        <div className="skeleton h-48 w-full rounded-[14px]" />
      </div>
    );
  }

  /*
   * An expired ad must go through renewal, not the normal edit path (the
   * backend refuses the normal path with `requiresRenewal`). A live ad opened
   * with `?renew=` would be rejected by the backend too, so both cases get an
   * explanation instead of a form that cannot submit.
   */
  if (renewMode && !isExpiredAd(ad)) {
    return (
      <div className="surface p-8 text-center">
        <h2 className="text-[17px] font-bold text-ink-900">
          This ad has not expired
        </h2>
        <p className="mt-2 text-[14px] text-ink-500">
          Renewal is only for ads that have reached the end of their listing
          window. You can edit this ad from My Ads instead.
        </p>
        <Link
          href="/my-dashboard"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-[10px] bg-brand-500 px-6 text-sm font-semibold text-ink-900"
        >
          Go to My Ads
        </Link>
      </div>
    );
  }

  if (!renewMode && isExpiredAd(ad)) {
    return (
      <div className="surface p-8 text-center">
        <h2 className="text-[17px] font-bold text-ink-900">
          This ad has expired
        </h2>
        <p className="mt-2 text-[14px] text-ink-500">
          Renew it as Golden or Premium to make it live again. Its current
          details and photos will be kept for you to review.
        </p>
        <Link
          href={`/post-ad?renew=${ad._id}`}
          className="mt-5 inline-flex h-11 items-center justify-center rounded-[10px] bg-brand-500 px-6 text-sm font-semibold text-ink-900"
        >
          Renew this ad
        </Link>
      </div>
    );
  }

  return <AdForm editingAd={ad} renewMode={renewMode} />;
}
