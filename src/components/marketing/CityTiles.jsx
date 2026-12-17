import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { slugify } from "@/lib/slug";
import { PUBLIC_CATEGORIES } from "@/lib/categories";

/**
 * Homepage city tiles.
 *
 * Shows exactly the cities an admin has marked as top, which by definition is
 * also exactly the cities that have an uploaded tile image - the admin screen
 * will not let a city be promoted without one. The image is the preview a
 * visitor sees for that city's ads, so a tile is never rendered photo-less.
 *
 * Each tile links to the normal listing page for that city,
 * `/[category]/[city]`, so a visitor lands on the same screen as any other
 * search result - ad grid, filter rail, quick filters, breadcrumbs and
 * pagination - rather than a stripped-down page of their own. The category
 * filter in that rail lists the categories the site offers.
 */
/** Which category a tile opens. */
const DEFAULT_CATEGORY = PUBLIC_CATEGORIES[0].slug;

export function CityTiles({ cities, className }) {
  if (!cities?.length) return null;

  return (
    <section
      className={`border-y border-hairline bg-white py-12 sm:py-16 ${className || ""}`}
      aria-labelledby="top-cities-h"
    >
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-700">
              Popular cities
            </p>
            <h2
              id="top-cities-h"
              className="mt-2 font-display text-[31px] font-bold leading-tight text-ink-900 sm:text-[40px]"
            >
              Cities we cover
            </h2>
          </div>
          <p className="max-w-sm text-[14px] leading-relaxed text-ink-500 sm:text-right">
            Jump straight into every listing in your city.
          </p>
        </div>

        <ul className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {cities.map((city) => (
            <li key={`${city.stateName}-${city.name}`}>
              <Link
                href={`/${DEFAULT_CATEGORY}/${slugify(city.name)}`}
                className="group surface block overflow-hidden rounded-[18px] transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[var(--shadow-card-hover)]"
              >
                {/* Landscape image so the card reads as a wide city postcard. */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-ink-100">
                  <Image
                    src={city.imageUrl}
                    alt={`${city.name}, ${city.stateName}`}
                    fill
                    sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                    loading="lazy"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 px-3.5 py-3 sm:px-4 sm:py-3.5">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-[17px] font-bold leading-tight text-ink-900 transition-colors group-hover:text-brand-700 sm:text-[19px]">
                      {city.name}
                    </h3>
                    {city.stateName ? (
                      <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-ink-500">
                        <MapPin
                          className="size-3 shrink-0 text-brand-600"
                          aria-hidden="true"
                        />
                        <span className="truncate">{city.stateName}</span>
                      </p>
                    ) : null}
                  </div>
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-full border border-hairline bg-[#fbf8f1] text-brand-700 transition-colors group-hover:border-brand-500 group-hover:bg-brand-500 group-hover:text-ink-900"
                    aria-hidden="true"
                  >
                    <ArrowUpRight className="size-3.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {/* Fallback discovery for anyone who has not marked cities top yet. */}
        <p className="mt-7 text-[13.5px] text-ink-500">
          Looking for somewhere else?{" "}
          <Link
            href="/call-girls"
            className="font-semibold text-brand-700 hover:underline"
          >
            Browse all ads →
          </Link>
        </p>
      </div>
    </section>
  );
}
