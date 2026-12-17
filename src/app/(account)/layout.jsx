/**
 * Account area chrome.
 *
 * Deliberately bare: the member dashboard and the admin panel each supply their
 * own shell (dark rail + white workspace), so the public header, footer,
 * mobile bottom nav and age gate are intentionally absent here.
 *
 * `force-dynamic` is the honest setting for this whole segment. Every page
 * here is behind a bearer token and fetches its data client-side from
 * /api/v1/*, so there is nothing to prerender and nothing for a crawler to
 * index. Opting out of static generation also removes the "useSearchParams()
 * should be wrapped in a suspense boundary" constraint that the client-side
 * nav highlighting would otherwise impose on each of the nine admin pages
 * individually.
 */
export const dynamic = "force-dynamic";

/**
 * No page in this segment may be indexed, so the rule is declared once here
 * rather than on each of the twelve pages below it.
 *
 * Every one of them already sets `noIndex` individually, which is correct but
 * fragile: it makes the safe state depend on remembering to repeat it, so the
 * next admin page someone adds is indexable by omission. A layout-level
 * `robots` is inherited by any child that does not override it, which makes
 * "private" the default rather than the exception.
 *
 * Only `robots` is set. A child page's own `title`/`description` still win, and
 * declaring a canonical here would hand every account page the same one.
 */
export const metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AccountLayout({ children }) {
  return <div id="main-content">{children}</div>;
}
