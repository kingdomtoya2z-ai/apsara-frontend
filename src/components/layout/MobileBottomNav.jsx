"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Plus,
  MessageCircle,
  User,
  LayoutDashboard,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { accountHref } from "@/lib/account";
import { getStates } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CitySearchBar } from "@/components/search/CitySearchBar";

/**
 * Mobile bottom navigation.
 * One-thumb access to the four primary destinations, plus an emphasised Post Ad
 * action in the centre.
 *
 * Search opens a bottom sheet rather than navigating away, so the visitor can
 * search and stay on the page they were reading.
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, isAdmin } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);

  // The taxonomy drives the sheet's state -> city -> area cascade. Fetched on
  // first open (not on mount) so a visitor who never searches never pays for
  // it, and grouped properly by state so the cascade behaves.
  const [taxonomy, setTaxonomy] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const openSearch = () => {
    if (!loaded) {
      getStates()
        .then(({ states }) => {
          setTaxonomy(
            (states || []).map((s) => ({
              name: s.name,
              cities: (s.cities || []).map((c) => ({
                name: c.name,
                locations: (c.locations || [])
                  .map((l) => (typeof l === "string" ? l : l?.name))
                  .filter(Boolean),
              })),
            })),
          );
          setLoaded(true);
        })
        .catch(() => setLoaded(true));
    }
    setSearchOpen(true);
  };

  const profileHref = accountHref(user);
  const isActive = (href, exact) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <nav
        aria-label="Primary mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-hairline bg-[#fdfbf7]/97 pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-bottomnav)] backdrop-blur lg:hidden"
      >
        <div className="grid grid-cols-5 items-center">
          <BottomLink
            href="/"
            icon={Home}
            label="Home"
            active={isActive("/", true)}
          />

          <button
            type="button"
            onClick={openSearch}
            aria-label="Search"
            aria-haspopup="dialog"
            className="flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold text-ink-500 transition-colors"
          >
            <Search className="size-[21px]" aria-hidden="true" />
            Search
          </button>

          {/* Centre action. For an admin this is the panel, so the bar still has
              four destinations and the thumb still lands on something useful. */}
          <div className="flex justify-center">
            <Link
              href={isAdmin ? "/dashboard" : "/post-ad"}
              aria-label={isAdmin ? "Admin panel" : "Post a free ad"}
              className="-mt-6 grid size-13 place-items-center rounded-full bg-brand-500 text-ink-900 shadow-[0_8px_22px_rgb(199_166_106_/_0.45)] ring-4 ring-white transition-colors hover:bg-brand-400"
            >
              {isAdmin ? (
                <LayoutDashboard className="size-6" aria-hidden="true" />
              ) : (
                <Plus className="size-6" aria-hidden="true" />
              )}
            </Link>
          </div>

          <BottomLink
            href="/contact"
            icon={MessageCircle}
            label="Contact"
            active={isActive("/contact")}
          />
          <BottomLink
            href={profileHref}
            icon={User}
            label="Profile"
            active={isActive("/profile")}
          />
        </div>
      </nav>

      <CitySearchBar
        variant="sheet"
        taxonomy={taxonomy}
        open={searchOpen}
        onOpenChange={setSearchOpen}
      />
    </>
  );
}

function BottomLink({ href, icon: Icon, label, active }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold transition-colors",
        active ? "text-brand-700" : "text-ink-500",
      )}
    >
      <Icon className="size-[21px]" aria-hidden="true" />
      {label}
    </Link>
  );
}
