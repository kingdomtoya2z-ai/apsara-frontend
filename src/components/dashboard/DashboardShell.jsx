"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Megaphone,
  User,
  Coins,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Home,
  Plus,
  Settings,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { BRAND, SITE_NAME } from "@/lib/site";
import { ACCOUNT_SECTIONS } from "@/lib/account";

export const ICONS = {
  User,
  Megaphone,
  Coins,
  Plus,
  Settings,
  ShieldCheck,
  LayoutDashboard,
  Home,
  LogOut,
};

/**
 * Member sidebar entries.
 *
 * The account sections come straight from ACCOUNT_SECTIONS, so the sidebar and
 * the tab strip can never disagree, then one extra destination that is not an
 * account section (the at-a-glance ad dashboard).
 *
 * Sections flagged `sidebar: false` are filtered out. They remain tabs on the
 * profile page but are not rail entries - "My ads" duplicated the Ad dashboard
 * link below, and "Coins" is a panel rather than somewhere you navigate to.
 */
export function memberNav(user) {
  const isAdmin = user?.role === "admin";

  /*
   * An admin does not use the member area at all. `RequireAuth memberOnly`
   * already redirects them away from /post-ad and /my-dashboard, so offering
   * those links here would be offering a dead end - the same two entries are
   * removed that the guard blocks.
   */
  const sections = ACCOUNT_SECTIONS.filter(
    (s) => s.sidebar !== false && !(isAdmin && s.id === "postAds"),
  );

  /*
   * Falls back to /my-dashboard, not "/profile": there is no /profile route, so
   * pointing at it 404s the moment the sidebar renders before the session has
   * finished restoring. Both destinations show the same sections.
   */
  const profileHref = user?._id ? `/profile/${user._id}` : "/my-dashboard";

  /*
   * An admin gets no account sections at all. Every one of them is a member
   * page - the profile and settings tabs included - and an admin clicking any of
   * them would land back in the member area they are not meant to use. The
   * rail is reduced to the panel plus the one genuinely public page.
   */
  const account = (isAdmin ? [] : sections).map((s) => {
    /*
     * "Post an ad" needs both prerequisites: a verified email and a phone
     * number on the account. Shown as a nudge next to the item, not as a
     * broken link.
     */
    let lockReason = "";
    if (user && (s.requiresPhone || s.requiresVerified)) {
      if (s.requiresVerified && !user.isVerified) {
        lockReason = "Verify your email address first";
      } else if (s.requiresPhone && !user.phoneNo) {
        lockReason = "Add a phone number in your profile first";
      }
    }

    return {
      href: `${profileHref}?tab=${s.tab}`,
      label: s.label,
      icon: ICONS[s.icon] || User,
      tab: s.tab,
      description: s.description,
      locked: Boolean(lockReason),
      lockReason,
    };
  });

  const tools = [
    // Admins get the admin panel in place of the member ad dashboard, so the
    // rail always points at the dashboard that account actually uses.
    isAdmin
      ? { href: "/dashboard", label: "Admin panel", icon: LayoutDashboard }
      : { href: "/my-dashboard", label: "Ad dashboard", icon: LayoutDashboard },
  ];

  return [
    ...(account.length ? [{ group: "Account", items: account }] : []),
    { group: "More", items: tools },
  ];
}

/** Flatten the grouped nav for a single-page sidebar (admin uses its own). */
export function flattenNav(nav) {
  return nav.flatMap((g) => g.items ?? [g]);
}

/**
 * Dashboard shell.
 *
 * Member studio look: a floating rounded navy rail with a champagne-gold active
 * chip on an ivory canvas, and a light editorial top bar carrying the serif
 * page title. Full-height on desktop, a slide-over on mobile. All navigation,
 * active-state and auth logic is unchanged.
 */
export function DashboardShell({ nav, title, description, children, actions }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas lg:pl-[17.5rem]">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="skeleton h-9 w-56" />
            <div className="skeleton mt-6 h-64 w-full rounded-[18px]" />
          </div>
        </div>
      }
    >
      <DashboardShellInner
        nav={nav}
        title={title}
        description={description}
        actions={actions}
      >
        {children}
      </DashboardShellInner>
    </Suspense>
  );
}

function DashboardShellInner({ nav, title, description, children, actions }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, logout } = useAuth();
  const router = useRouter();

  useEffect(() => setOpen(false), [pathname, searchParams]);

  // A bare /profile/123 means the "profile" section, so an explicit ?tab= is
  // optional in the URL without breaking the highlight.
  const rawTab = searchParams.get("tab");
  const currentTab = rawTab || (pathname.startsWith("/profile/") ? "profile" : null);

  const isActive = (item) => {
    const [itemPath, itemQuery] = item.href.split("?");
    const matchesPath =
      pathname === itemPath || pathname.startsWith(`${itemPath}/`);
    if (!matchesPath) return false;
    if (!item.tab) return !currentTab || !itemQuery;
    return currentTab === item.tab;
  };

  const groups = nav.map((g) => ({
    ...g,
    items: (g.items ?? []).map((item) => ({ ...item, active: isActive(item) })),
  }));

  const sidebar = (
    <nav
      className="relative flex h-full flex-col overflow-y-auto overscroll-contain"
      aria-label="Account"
    >
      {/* Brand lockup + member identity */}
      <div className="px-5 pb-4 pt-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1 ring-1 ring-brand-300/50">
            <Image
              src={BRAND.logo}
              alt=""
              width={BRAND.logoWidth}
              height={BRAND.logoHeight}
              className="size-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[16px] font-semibold italic text-brand-100">
              {SITE_NAME}
            </p>
            <p className="mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.18em] text-white/40">
              Member studio
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.05] p-3">
          <Avatar user={user} />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">
              Signed in
            </p>
            <p className="truncate text-[14px] font-bold text-white">
              {user?.firstName ? `Hi, ${user.firstName}` : "My account"}
            </p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="flex-1">
        {groups.map((group) => (
          <div key={group.group} className="px-3 pb-2">
            {group.group ? (
              <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-300/60">
                {group.group}
              </p>
            ) : null}
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] font-semibold transition-colors",
                      item.active
                        ? "bg-brand-500 text-ink-900 shadow-[0_6px_18px_rgb(199_166_106_/_0.22)]"
                        : "text-white/70 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "size-4 shrink-0",
                        item.active
                          ? "text-ink-900"
                          : "text-brand-300/80 group-hover:text-brand-200",
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                    {item.locked ? (
                      <span
                        className="ml-auto shrink-0 rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-amber-200"
                        title={item.lockReason || "Complete your account first"}
                      >
                        Locked
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Footer actions */}
      <div className="mt-auto space-y-1 border-t border-white/10 px-3 py-4">
        {/* Admins reach the panel from the "More" group above, so it is not
            repeated down here. */}
        <FooterLink href="/" icon={Home}>
          Back to site
        </FooterLink>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          className="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] font-semibold text-rose-300/90 transition-colors hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          Log out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas">
      {/* Desktop rail - floating, rounded panel */}
      <aside className="fixed bottom-4 left-4 top-4 z-40 hidden w-64 overflow-hidden rounded-[24px] bg-ink-900 shadow-[0_24px_60px_rgb(15_23_39_/_0.28)] ring-1 ring-white/10 lg:block">
        <div
          className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-brand-500/20 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 -left-16 size-48 rounded-full bg-rose-500/15 blur-2xl"
          aria-hidden="true"
        />
        {sidebar}
      </aside>

      {/* Mobile slide-over */}
      {open ? (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full bg-ink-900/60 backdrop-blur-sm"
          />
          <aside className="relative h-full w-[290px] max-w-[86vw] overflow-hidden bg-ink-900 shadow-[0_24px_60px_rgb(15_23_39_/_0.4)]">
            <div
              className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-brand-500/20 blur-2xl"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 z-10 grid size-8 place-items-center rounded-[8px] text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4.5" />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[17.5rem]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-hairline/80 bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open account menu"
              aria-expanded={open}
              className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-hairline bg-white text-ink-700 shadow-sm transition-colors hover:border-brand-300 hover:text-brand-700 lg:hidden"
            >
              <Menu className="size-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-700">
                Member studio
              </p>
              <h1 className="truncate font-display text-[21px] font-bold leading-tight text-ink-900 sm:text-[26px]">
                {title}
              </h1>
              {description ? (
                <p className="mt-0.5 truncate text-[12.5px] text-ink-500">
                  {description}
                </p>
              ) : null}
            </div>

            {actions}
            <Link
              href="/post-ad"
              className="hidden h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-brand-500 px-4 text-[13px] font-semibold text-ink-900 shadow-sm transition-colors hover:bg-brand-400 sm:inline-flex"
            >
              <Plus className="size-4" aria-hidden="true" />
              Post ad
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function FooterLink({ href, icon: Icon, children }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </Link>
  );
}

/** Initial-based avatar; the user object has no avatar field. */
function Avatar({ user }) {
  const name = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "?";

  return (
    <span
      className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-500 text-[13px] font-bold text-ink-900 ring-2 ring-white/10"
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
