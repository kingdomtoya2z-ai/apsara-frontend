"use client";

import { CitySearchBar } from "@/components/search/CitySearchBar";

/**
 * Hero search on the home page.
 *
 * A thin client island so the hero still streams from the server; the component
 * it wraps is the same one used by the header and the mobile sheet.
 */
export function HeroSearch({ taxonomy, cities, className }) {
  return (
    <div className={className}>
      <CitySearchBar variant="inline" taxonomy={taxonomy} cities={cities} />
    </div>
  );
}
