import Link from "next/link";
import { Home, Search, LifeBuoy } from "lucide-react";
import { PUBLIC_CATEGORIES } from "@/lib/categories";
import { buildMetadata } from "@/lib/seo";
import { buttonClasses } from "@/components/ui/Button";

export const metadata = buildMetadata({
  title: "Page Not Found | apsara of india",
  description: "The page you are looking for does not exist or has been moved.",
  path: "/404",
  noIndex: true,
});

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-20 text-center sm:py-28">
      <p
        className="font-display text-[88px] font-bold italic leading-none tracking-tight text-brand-500 sm:text-[128px]"
        aria-hidden="true"
      >
        404
      </p>
      <h1 className="mt-2 text-[26px] font-extrabold text-ink-900 sm:text-[32px]">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-500">
        The page you are looking for does not exist, has been moved, or the ad
        has been removed.
      </p>

      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
        <Link href="/" className={buttonClasses("primary", "lg")}>
          <Home className="size-4.5" aria-hidden="true" />
          Go to Home
        </Link>
        <Link
          href="/call-girls"
          className={buttonClasses("secondary", "lg")}
        >
          <Search className="size-4.5" aria-hidden="true" />
          Browse Ads
        </Link>
      </div>

      <nav className="mt-12 w-full max-w-2xl" aria-label="Quick links">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-400">
          Popular categories
        </h2>
        <ul className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {PUBLIC_CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/${c.slug}`}
                className="inline-flex h-10 items-center rounded-[10px] border border-hairline px-4 text-[13.5px] font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 flex flex-wrap items-center justify-center gap-4 text-[13.5px] text-ink-500">
          <Link href="/contact" className="inline-flex items-center gap-1.5 hover:text-brand-700">
            <LifeBuoy className="size-4" aria-hidden="true" />
            Contact support
          </Link>
          <Link href="/privacy-policy" className="hover:text-brand-700">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-brand-700">
            Terms
          </Link>
        </p>
      </nav>
    </div>
  );
}
