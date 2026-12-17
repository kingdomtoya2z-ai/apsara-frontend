import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { Mail, Instagram, Facebook, Youtube, MapPin } from "lucide-react";
import { BRAND, SITE_NAME, SITE_TAGLINE, CONTACT } from "@/lib/site";
import { PUBLIC_CATEGORIES } from "@/lib/categories";
import { slugify } from "@/lib/slug";
import { containerPageClass } from "./constants";

/**
 * Footer.
 * Cities are passed in from the server so the whole footer — including the
 * city list — is in the initial HTML instead of arriving after a client fetch.
 */
export function Footer({ cities = [] }) {
  const year = new Date().getFullYear();
  const featured = cities.slice(0, 24);

  return (
    <footer className="pb-safe-nav mt-10 border-t border-brand-500/40 bg-ink-900 text-ink-200 sm:mt-12">
      <div
        className="h-px bg-gradient-to-r from-transparent via-brand-500/70 to-transparent"
        aria-hidden="true"
      />
      {/* Top: brand + link columns */}
      <div className={containerPageClass}>
        <div className="grid gap-6 py-8 md:grid-cols-2 sm:gap-8 sm:py-10 lg:grid-cols-12 lg:gap-6">
          {/* Brand */}
          <div className="lg:col-span-4">
            <Link href="/" aria-label={`${SITE_NAME} home`} className="inline-block">
              <Image
                src={BRAND.logo}
                alt={`${SITE_NAME} — ${SITE_TAGLINE}`}
                width={BRAND.logoWidth}
                height={BRAND.logoHeight}
                className="h-12 w-auto rounded-full ring-1 ring-brand-500/30 sm:h-14"
              />
            </Link>
            <p className="mt-3 max-w-xs text-[12.5px] leading-relaxed text-ink-300">
              India&apos;s premium dating &amp; social classifieds. Connect,
              chat and meet your way with refined profiles near you.
            </p>

            <ul className="mt-3.5 space-y-1.5 text-[12.5px] text-ink-300">
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 size-3.5 shrink-0 text-brand-400" aria-hidden="true" />
                <a
                  href={`mailto:${CONTACT.infoEmail}`}
                  className="break-anywhere transition-colors hover:text-brand-200"
                >
                  {CONTACT.infoEmail}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-brand-400" aria-hidden="true" />
                <span>{CONTACT.country}</span>
              </li>
            </ul>
          </div>

          {/* Quick links */}
          <nav className="lg:col-span-2" aria-labelledby="footer-quick">
            <h2
              id="footer-quick"
              className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-300"
            >
              Quick Links
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-[12.5px]">
              <FooterLink href="/">Home</FooterLink>
              <FooterLink href="/call-girls">Search by Location</FooterLink>
              <FooterLink href="/post-ad">Post Free Ad</FooterLink>
              <FooterLink href="/contact">Contact Us</FooterLink>
              {PUBLIC_CATEGORIES.map((c) => (
                <FooterLink key={c.slug} href={`/${c.slug}`}>
                  {c.name}
                </FooterLink>
              ))}
            </ul>
          </nav>

          {/* Cities */}
          <nav className="lg:col-span-3" aria-labelledby="footer-cities">
            <h2
              id="footer-cities"
              className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-300"
            >
              Top Cities
            </h2>
            {featured.length ? (
              <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12.5px] sm:grid-cols-3 lg:grid-cols-2">
                {featured.map((city) => (
                  <FooterLink
                    key={`${city.stateName}-${city.name}`}
                    href={`/call-girls/${slugify(city.name)}`}
                  >
                    {city.name}
                  </FooterLink>
                ))}
              </ul>
            ) : (
              <p className="mt-2.5 text-[12.5px] text-ink-400">
                City listings coming soon.
              </p>
            )}
          </nav>

          {/* Legal */}
          <nav className="lg:col-span-3" aria-labelledby="footer-legal">
            <h2
              id="footer-legal"
              className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-300"
            >
              Legal
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-[12.5px]">
              <FooterLink href="/privacy-policy">Privacy Policy</FooterLink>
              <FooterLink href="/terms">Terms &amp; Conditions</FooterLink>
              <FooterLink href="/terms">Disclaimer</FooterLink>
            </ul>

            <h2 className="mt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-300">
              Follow Us
            </h2>
            <ul className="mt-2 flex items-center gap-1.5">
              <SocialLink href="https://www.instagram.com/" label="Instagram">
                <Instagram className="size-3.5" />
              </SocialLink>
              <SocialLink href="https://www.facebook.com/" label="Facebook">
                <Facebook className="size-3.5" />
              </SocialLink>
              <SocialLink href="https://www.youtube.com/" label="YouTube">
                <Youtube className="size-3.5" />
              </SocialLink>
            </ul>
          </nav>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 bg-[#111c2f]">
        <div className={containerPageClass}>
          <div className="flex flex-col items-center justify-between gap-2 py-3.5 text-center sm:flex-row sm:text-left">
            <p className="text-[12px] text-ink-400">
              © {year} {SITE_NAME} — {SITE_TAGLINE}. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              {/* DMCA protection badge. Opens the official status page in a
                  new tab; the helper script below adds the site's popup. */}
              <a
                href="https://www.dmca.com/Protection/Status.aspx?ID=202213f1-646b-4530-a598-6371fb36ffd8"
                title="DMCA.com Protection Status"
                target="_blank"
                rel="noopener noreferrer"
                className="dmca-badge inline-flex shrink-0 opacity-90 transition-opacity hover:opacity-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/_dmca_premi_badge_4.png"
                  alt="DMCA.com Protection Status"
                  width={135}
                  height={28}
                  className="h-7 w-auto"
                />
              </a>

              {/* A bare flex nav of links, not a list: FooterLink renders an
                  <li> for the column lists above, and nesting those here in a
                  <nav> produced <li> inside <li>. */}
              <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <Link
                  href="/terms"
                  className="text-[12px] text-ink-300 transition-colors hover:text-brand-200"
                >
                  Terms
                </Link>
                <Link
                  href="/privacy-policy"
                  className="text-[12px] text-ink-300 transition-colors hover:text-brand-200"
                >
                  Privacy
                </Link>
                <Link
                  href="/contact"
                  className="text-[12px] text-ink-300 transition-colors hover:text-brand-200"
                >
                  Contact
                </Link>
              </nav>
            </div>
          </div>
          <p className="pb-4 text-center text-[11px] leading-snug text-ink-400 sm:text-left">
            {SITE_NAME} is an independent classifieds platform. We are not an
            agency and are not a party to any arrangement made between users. All
            profiles are user-submitted and reviewed for moderation only.{" "}
            <Link href="/terms" className="text-ink-300 underline hover:text-brand-200">
              Read our full disclaimer
            </Link>
            .
          </p>
        </div>
      </div>

      <Script
        src="https://images.dmca.com/Badges/DMCABadgeHelper.min.js"
        strategy="afterInteractive"
      />
    </footer>
  );
}

function FooterLink({ href, children, className }) {
  return (
    <li>
      <Link
        href={href}
        className={
          className ||
          "text-ink-300 transition-colors hover:text-brand-200"
        }
      >
        {children}
      </Link>
    </li>
  );
}

function SocialLink({ href, label, children }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className="grid size-8 place-items-center rounded-full border border-white/15 text-ink-300 transition-colors hover:border-brand-400 hover:bg-white/5 hover:text-brand-200"
      >
        {children}
      </a>
    </li>
  );
}
