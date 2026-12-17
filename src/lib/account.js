/**
 * The member account surface, defined once.
 *
 * The React app kept the sidebar entries and the dashboard tab strip in two
 * separate hardcoded lists, so they drifted: "Post ad" and "Settings" existed
 * as tabs with no way to reach them from the sidebar, and "My ads" appeared
 * twice (once in the sidebar, once as the /my-dashboard page).
 *
 * Deriving the tab strip AND the sidebar from this one list means every section
 * is reachable from both, by construction.
 *
 * `sidebar: false` opts a section out of the sidebar only. "My ads" and
 * "Coins" are panels of the profile page rather than destinations in their own
 * right - "My ads" in particular duplicated the /my-dashboard entry, which is
 * the real ad list. They stay on the profile tab strip, where they are reached
 * from, and drop out of the rail so the rail lists places you go rather than
 * panels you switch between.
 */
export const ACCOUNT_SECTIONS = [
  {
    id: "profile",
    tab: "profile",
    label: "My profile",
    icon: "User",
    description: "Name, photo, phone and location",
  },
  {
    id: "ads",
    tab: "ads",
    label: "My ads",
    icon: "Megaphone",
    description: "Every listing you have posted",
    /** Tab only - the sidebar's real ad list is the Ad dashboard entry. */
    sidebar: false,
  },
  {
    id: "coins",
    tab: "coins",
    label: "Coins",
    icon: "Coins",
    description: "Balance, usage and top-up packages",
    sidebar: false,
  },
  {
    id: "postAds",
    tab: "postAds",
    label: "Post an ad",
    icon: "Plus",
    description: "Create a new free listing",
    /** Publishing also needs a verified email (the backend refuses otherwise). */
    requiresPhone: true,
    requiresVerified: true,
  },
  {
    id: "settings",
    tab: "settings",
    label: "Settings",
    icon: "Settings",
    description: "Session and account deletion",
  },
];

export const DEFAULT_SECTION = "profile";

export function getSection(tab) {
  return (
    ACCOUNT_SECTIONS.find((s) => s.tab === tab) ||
    ACCOUNT_SECTIONS.find((s) => s.id === DEFAULT_SECTION)
  );
}

/**
 * Where a signed-in user's avatar / "My account" entry point should go.
 *
 * Admins do not use the member area, so their avatar opens the admin panel
 * rather than the member profile. Used by the header (desktop and mobile
 * sheet) and the mobile bottom nav, so "click your name" means the same thing
 * everywhere.
 *
 * The /my-dashboard fallback covers the window where the session is still
 * restoring and there is no user id yet.
 */
export function accountHref(user) {
  if (!user) return "/login";
  if (user.role === "admin") return "/dashboard";
  return user._id ? `/profile/${user._id}` : "/my-dashboard";
}
