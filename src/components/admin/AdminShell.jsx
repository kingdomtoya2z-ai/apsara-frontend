"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Coins,
  ClipboardCheck,
  Megaphone,
  Star,
  MapPin,
  Search,
  Image as ImageIcon,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/site";

export const ADMIN_NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/requests", label: "Ad requests", icon: ClipboardCheck },
  { href: "/dashboard/ads", label: "Manage ads", icon: Megaphone },
  { href: "/dashboard/users", label: "Users", icon: Users },
  { href: "/dashboard/coins", label: "Coins added", icon: Coins },
  { href: "/dashboard/top-cities", label: "Top cities", icon: Star },
  { href: "/dashboard/locations", label: "States & cities", icon: MapPin },
  { href: "/dashboard/seo", label: "SEO", icon: Search },
  { href: "/dashboard/banners", label: "Banners", icon: ImageIcon },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

/**
 * Admin panel shell: dark rail, white workspace, pink accents.
 * The visual split from the consumer site makes it obvious which experience you
 * are in.
 */
/**
 * Admin panel shell: dark rail, white workspace, pink accents.
 *
 * The Suspense boundary lives here because the rail reads `usePathname` and
 * `useSearchParams` to highlight the current page. Those hooks opt a route out
 * of static prerendering unless something above them can suspend, so the
 * boundary is part of this component's contract rather than something each of
 * the nine admin pages has to remember.
 */
export function AdminShell({ title, description, children, actions }) {
  return (
    <RequireAuth adminOnly>
      <Suspense
        fallback={
          <div className="container-page py-16">
            <div className="skeleton mx-auto h-8 w-56" />
            <div className="skeleton mx-auto mt-6 h-64 w-full max-w-6xl rounded-[14px]" />
          </div>
        }
      >
        <AdminShellInner
          title={title}
          description={description}
          actions={actions}
        >
          {children}
        </AdminShellInner>
      </Suspense>
    </RequireAuth>
  );
}

function AdminShellInner({ title, description, children, actions }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const router = useRouter();

  // Close the mobile drawer on navigation.
  useEffect(() => setOpen(false), [pathname]);

  const items = ADMIN_NAV.map((item) => ({
    ...item,
    active: item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  }));

  const nav = (
    <nav className="flex h-full flex-col" aria-label="Admin navigation">
      <div className="px-5 py-5">
        <Link href="/" className="block">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/40">
            {SITE_NAME}
          </p>
          <p className="mt-0.5 text-[15px] font-bold text-white">Admin panel</p>
        </Link>
      </div>

      <ul className="flex-1 space-y-0.5 px-3">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13.5px] font-semibold transition-colors",
                item.active
                  ? "bg-brand-500 text-ink-900"
                  : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              <item.icon className="size-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>

      <ul className="space-y-0.5 border-t border-white/10 px-3 py-3">
        <li>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13.5px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Home className="size-4" aria-hidden="true" />
            Back to site
          </Link>
        </li>
        <li>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13.5px] font-semibold text-red-300 transition-colors hover:bg-white/10 hover:text-red-200"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        </li>
      </ul>

      {user ? (
        <p className="border-t border-white/10 px-5 py-3 text-[11.5px] text-white/40">
          {user.firstName} {user.lastName}
        </p>
      ) : null}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 bg-admin-bg lg:block">
        {nav}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full bg-ink-900/60"
          />
          <aside className="relative h-full w-[270px] bg-admin-bg">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 grid size-8 place-items-center rounded-[8px] text-white/60 hover:bg-white/10"
            >
              <X className="size-4.5" />
            </button>
            {nav}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open admin menu"
              className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-hairline text-ink-700 transition-colors hover:bg-ink-50 lg:hidden"
            >
              <Menu className="size-5" />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[17px] font-extrabold text-ink-900">
                {title}
              </h1>
              {description ? (
                <p className="truncate text-[12.5px] text-ink-500">
                  {description}
                </p>
              ) : null}
            </div>

            {actions}
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
