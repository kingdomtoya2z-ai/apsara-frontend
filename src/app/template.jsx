import { RouteProgress } from "@/components/RouteProgress";

/**
 * Per-navigation template.
 *
 * Next re-mounts this subtree on *every* navigation - including query-string
 * only changes - so `RouteProgress` gets a fresh instance the instant the user
 * clicks a link. That is what lets the full-screen loader appear immediately,
 * rather than after the RSC payload has been fetched and the new page
 * committed. It also covers a hard load or refresh, since the markup ships
 * with the loader already visible.
 *
 * `RouteProgress` deliberately reads only `usePathname`. A `useSearchParams()`
 * read would force Next to bail out of prerendering this subtree for every
 * statically rendered page (including /404), pushing the loader back to
 * client-only and reopening the very gap it exists to cover.
 *
 * The minimum height stops the viewport collapsing - and the scroll position
 * jumping - when navigating from a long page to a short one.
 */
export default function Template({ children }) {
  return (
    <>
      <RouteProgress />
      <div className="min-h-[60vh]">{children}</div>
    </>
  );
}
