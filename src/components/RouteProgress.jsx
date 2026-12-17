"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { BRAND, SITE_NAME } from "@/lib/site";
import { resetScrollLock } from "@/lib/scrollLock";

/**
 * How long the overlay stays up after a page change: one second.
 *
 * A flat duration, deliberately. An earlier version tried to be clever - reveal
 * the overlay only once a navigation had dragged past a threshold, then retire
 * it at a ceiling. It could not tell a page that was still loading from a page
 * sitting idle, because it can only see the route it has already committed to,
 * never "a navigation has begun". Since `template.jsx` re-mounts this component
 * on every navigation, each remount re-armed the reveal timer and the overlay
 * would pop back up over a page that had already arrived, then sit there.
 *
 * One timer, armed on the route change, always cleared, is something that cannot
 * go wrong.
 */
export const ROUTE_FEEDBACK_MS = 1000;

/**
 * Full-screen page-change loader.
 *
 * Mounted from `app/template.jsx`, which Next re-mounts on every navigation.
 *
 * Keyed on `pathname`, so a page change always restarts the second - including
 * a change that only moves the query string, which does not remount the
 * template but does still feel like a page change (a filter, a sort, a page
 * number).
 *
 * It reads no `useSearchParams()`: that hook in a client component makes Next
 * bail out of prerendering any page that renders a header, which broke
 * /reset-password. `usePathname` is enough here.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // A new page should never inherit a scroll lock from the page you left.
    // This is also the self-heal for any overlay that ever leaks its lock.
    resetScrollLock();

    setBusy(true);
    const t = setTimeout(() => setBusy(false), ROUTE_FEEDBACK_MS);

    return () => {
      clearTimeout(t);
      // Superseded by a newer page change, or unmounted.
      setBusy(false);
    };
  }, [pathname]);

  /*
   * This deliberately does NOT lock body scroll. It used to, which meant the
   * user could not scroll for a second after every navigation, and a second
   * click inside that window re-took the lock - filtering or paging through
   * results felt like the page had frozen. Capturing pointer events is enough
   * for a passive progress indicator. Overlays that stay open until dismissed
   * (dialogs, the nav drawer) still lock, via `lockScroll()`.
   */

  return (
    <div
      className={[
        "fixed inset-0 z-[150] flex items-center justify-center px-6",
        "bg-canvas transition-opacity duration-200 ease-out motion-reduce:transition-none",
        busy ? "opacity-100" : "pointer-events-none opacity-0",
      ].join(" ")}
      role="status"
      aria-live="polite"
      aria-busy={busy}
      aria-label="Loading page"
    >
      {/* Brand wash, matching the home page hero so the loader reads as part of
          the site rather than a browser default. */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -left-32 -top-40 size-[520px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(199,166,106,.48) 0%, rgba(199,166,106,0) 70%)",
          }}
        />
        <div
          className="absolute -bottom-48 -right-24 size-[520px] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(183,124,135,.42) 0%, rgba(183,124,135,0) 70%)",
          }}
        />
      </div>

      <div className="relative flex w-full max-w-xs flex-col items-center text-center">
        <Image
          src={BRAND.logo}
          alt=""
          width={BRAND.logoWidth}
          height={BRAND.logoHeight}
          priority
          className="h-12 w-auto"
        />
        <p className="mt-4 font-display text-[17px] font-bold text-ink-900">{SITE_NAME}</p>
        <p className="mt-1 text-[13px] text-ink-500">Loading…</p>

        {/* Indeterminate bar. Driven entirely by CSS, from a class name that is
            identical on the server and the client - an interpolated
            `animate-[route-progress_${ms}ms...]` used to differ between the two
            and React reported an unpatchable hydration mismatch on this node. */}
        <div
          className="mt-6 h-1 w-full overflow-hidden rounded-full bg-ink-200"
          aria-hidden="true"
        >
          <div className="route-progress-bar h-full w-full origin-left rounded-full bg-brand-500" />
        </div>
      </div>
    </div>
  );
}
