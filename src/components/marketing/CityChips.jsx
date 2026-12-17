import Link from "next/link";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";

/**
 * City discovery grid.
 * Image cards on desktop, swipeable pill rail on mobile.
 */
export function CityCards({ cities, className }) {
  return (
    <ul
      className={cn(
        "grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4",
        className,
      )}
    >
      {cities.map((city) => (
        <li key={`${city.stateName}-${city.name}`}>
          <Link
            href={`/call-girls/${slugify(city.name)}`}
            className="group surface flex h-full flex-col justify-end overflow-hidden p-4 transition-shadow hover:shadow-[var(--shadow-card-hover)]"
          >
            <span className="text-[15px] font-bold text-ink-900 transition-colors group-hover:text-brand-700">
              {city.name}
            </span>
            {city.stateName ? (
              <span className="mt-0.5 text-[12.5px] text-ink-500">
                {city.stateName}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Horizontal swipeable rail — better on a phone than a squeezed grid. */
export function CityRail({ cities, className }) {
  return (
    <ul
      className={cn(
        "no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4",
        className,
      )}
    >
      {cities.map((city) => (
        <li
          key={`${city.stateName}-${city.name}`}
          className="w-[132px] shrink-0 snap-start"
        >
          <Link
            href={`/call-girls/${slugify(city.name)}`}
            className="flex h-[72px] w-full flex-col items-start justify-center rounded-[12px] border border-hairline bg-white px-3.5 text-left transition-colors hover:border-brand-300 hover:bg-brand-50"
          >
            <span className="text-[13.5px] font-bold leading-tight text-ink-900">
              {city.name}
            </span>
            {city.stateName ? (
              <span className="mt-0.5 truncate text-[11.5px] text-ink-400">
                {city.stateName}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Simple pill grid for the full city list. */
export function CityChips({ cities, limit, className }) {
  const list = limit ? cities.slice(0, limit) : cities;
  if (!list.length) {
    return (
      <p className="text-center text-[14px] text-ink-400">
        No cities configured yet.
      </p>
    );
  }
  return (
    <ul
      className={cn(
        "grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6",
        className,
      )}
    >
      {list.map((city) => (
        <li key={`${city.stateName}-${city.name}`}>
          <Link
            href={`/call-girls/${slugify(city.name)}`}
            className="flex h-10 items-center justify-center rounded-[10px] border border-brand-200 bg-brand-50 px-2 text-center text-[12.5px] font-semibold text-brand-700 transition-colors hover:border-brand-500 hover:bg-brand-500 hover:text-ink-900"
          >
            <span className="truncate">{city.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
