"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, Plus, LogOut, LayoutDashboard, User as UserIcon } from "lucide-react";
import { BRAND, SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import { lockScroll } from "@/lib/scrollLock";
import { PUBLIC_CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { accountHref } from "@/lib/account";
import { buttonClasses } from "@/components/ui/Button";

/** Sticky header. Height matches the `top-28` offset used by sticky sidebars. */
export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, ready, isAdmin, logout } = useAuth();

  useEffect(() => setOpen(false), [pathname]);

  // Lock body scroll while the mobile sheet is open.
  //
  // This one was the worst of the three: it snapshotted `body.style.overflow`
  // on every run, including the `open === false` run, and restored that snapshot
  // unconditionally. Mounted or re-run while another overlay held the lock, it
  // would write "hidden" back on the way out. The shared lock makes the
  // snapshot happen once, at the point the lock is actually taken.
  useEffect(() => {
    if (!open) return undefined;
    return lockScroll();
  }, [open]);

  const navLink = (href, label) => (
    <Link
      key={href}
      href={href}
      className={cn(
        "rounded-[8px] px-3 py-2 text-[12.5px] font-semibold uppercase tracking-[0.08em] transition-colors",
        pathname === href || pathname.startsWith(`${href}/`)
          ? "bg-brand-50 text-brand-800"
          : "text-ink-700 hover:text-brand-700",
      )}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-[#fdfbf7]/95 backdrop-blur supports-[backdrop-filter]:bg-[#fdfbf7]/88">
      <div className="container-page flex h-24 items-center justify-between gap-3">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label={`${SITE_NAME} home`}
        >
          <Image
            src={BRAND.logo}
            alt={`${SITE_NAME} — ${SITE_TAGLINE}`}
            width={BRAND.logoWidth}
            height={BRAND.logoHeight}
            priority
            /*
             * Sized by height at every breakpoint.
             *
             * The apsara of india lockup is square (1:1, transparent outside the
             * circle), so it must be driven by its height. The bar is h-24 to
             * give it room. Any sticky element that has to clear this bar has to
             * clear its height too: see top-28 on the profile rail and the
             * filter sidebar.
             */
            className="h-14 w-auto drop-shadow-sm sm:h-16 md:h-20"
          />
          <span className="hidden min-w-0 flex-col leading-none sm:flex">
            <span className="font-display text-[19px] font-bold tracking-[-0.02em] text-ink-900 md:text-[23px]">
              {SITE_NAME}
            </span>
            <span className="mt-1.5 hidden text-[8.5px] font-bold uppercase tracking-[0.18em] text-brand-700 md:block">
              {SITE_TAGLINE}
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Main navigation"
        >
          {navLink("/", "Home")}
          {PUBLIC_CATEGORIES.map((c) => navLink(`/${c.slug}`, c.name))}
        </nav>

        <div className="flex items-center gap-2">
          {/* Admins post nothing, so the CTA is replaced by their panel link
              further down rather than left as a link that bounces them. */}
          {!isAdmin ? (
            <Link
              href="/post-ad"
              className={buttonClasses("primary", "sm", "hidden sm:inline-flex")}
            >
              <Plus className="size-4" aria-hidden="true" />
              Post Ad
            </Link>
          ) : null}

          {ready && user ? (
            <>
              {isAdmin ? (
                <Link
                  href="/dashboard"
                  className={buttonClasses("secondary", "sm", "hidden lg:inline-flex")}
                >
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  Admin
                </Link>
              ) : null}
              <Link
                href={accountHref(user)}
                className={buttonClasses("secondary", "sm", "hidden lg:inline-flex")}
              >
                <UserIcon className="size-4" aria-hidden="true" />
                <span className="max-w-24 truncate">
                  {user.firstName || "My Account"}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className={buttonClasses("ghost", "iconSm", "hidden lg:inline-flex")}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="size-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonClasses("secondary", "sm", "hidden sm:inline-flex")}
              >
                Login
              </Link>
              <Link
                href="/signup"
                className={buttonClasses("primary", "sm", "hidden lg:inline-flex")}
              >
                Sign Up
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid size-10 place-items-center rounded-[10px] border border-hairline text-ink-700 transition-colors hover:bg-ink-50 lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile sheet */}
      {open ? (
        <div
          id="mobile-menu"
          className="border-t border-hairline bg-[#fdfbf7] lg:hidden"
        >
          <nav
            className="container-page flex flex-col gap-1 py-4"
            aria-label="Mobile navigation"
          >
            <SheetLink href="/">Home</SheetLink>
            {PUBLIC_CATEGORIES.map((c) => (
              <SheetLink key={c.slug} href={`/${c.slug}`}>
                {c.name}
              </SheetLink>
            ))}
            {!isAdmin ? <SheetLink href="/post-ad">Post Free Ad</SheetLink> : null}
            <SheetLink href="/contact">Contact Us</SheetLink>

            <div className="my-2 h-px bg-hairline" />

            {ready && user ? (
              <>
                <SheetLink href={accountHref(user)} icon={UserIcon}>
                  {user.firstName ? `Hi, ${user.firstName}` : "My Account"}
                </SheetLink>
                <SheetLink href="/my-dashboard">My Dashboard</SheetLink>
                {isAdmin ? (
                  <SheetLink href="/dashboard" icon={LayoutDashboard}>
                    Admin Dashboard
                  </SheetLink>
                ) : null}
                <button
                  type="button"
                  onClick={() => logout()}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[15px] font-semibold text-danger transition-colors hover:bg-danger-soft"
                >
                  <LogOut className="size-4.5" aria-hidden="true" />
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Link
                  href="/login"
                  className={buttonClasses("secondary", "md", "w-full")}
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className={buttonClasses("primary", "md", "w-full")}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

function SheetLink({ href, icon: Icon, children }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[15px] font-semibold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800"
    >
      {Icon ? <Icon className="size-4.5" aria-hidden="true" /> : null}
      {children}
    </Link>
  );
}
