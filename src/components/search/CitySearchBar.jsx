"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, MapPin } from "lucide-react";
import { PUBLIC_CATEGORIES } from "@/lib/categories";
import { slugify } from "@/lib/slug";
import { cn, formatNumber } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";
import { usePendingAction, PendingIcon } from "@/components/ui/Pending";

/**
 * The one search surface for the whole site.
 *
 * Replaces the old /search/location page. A text query is matched against the
 * city taxonomy and sent to that city's listing page, so every search resolves
 * to a real, crawlable URL rather than a query-string result view.
 *
 * The same component powers:
 *   - the hero bar on the home page
 *   - the header's Search action on desktop
 *   - a bottom sheet on mobile, opened from the bottom nav
 */
export function CitySearchBar({
  taxonomy = [],
  cities = [],
  variant = "inline",
  open: controlledOpen,
  onOpenChange,
  autoFocus = false,
  className,
}) {
  const router = useRouter();
  // The submit button goes busy until the new route commits.
  const { pending, navigate } = usePendingAction();
  const [uncontrolled, setUncontrolled] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolled;

  const setOpen = (v) => {
    if (!isControlled) setUncontrolled(v);
    onOpenChange?.(v);
  };

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  // Was referenced by the Area select and by go() but never declared, so
  // rendering that select threw a ReferenceError and took the whole sheet down.
  const [location, setLocation] = useState("");
  const inputRef = useRef(null);

  // Focus the field when a sheet/dialog opens.
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  /* ---------------- cascading option lists ---------------- */

  /**
   * Flat, de-duplicated list of city NAMES as strings.
   *
   * `cities` arrives from getAllCities() as objects ({name, stateName}), while
   * the taxonomy branch yields plain names. Using the two interchangeably made
   * the datalist render `key={[object Object]}`. And the same city name appears
   * under more than one state, so the list also needs de-duplicating or React
   * reports duplicate keys.
   */
  const flatCities = useMemo(() => {
    const names = cities.length
      ? cities.map((c) => (typeof c === "string" ? c : c?.name))
      : taxonomy.flatMap((s) => (s.cities || []).map((c) => c.name));

    const seen = new Set();
    const out = [];
    for (const raw of names) {
      const name = String(raw || "").trim();
      if (!name) continue;
      const dedupe = name.toLowerCase();
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      out.push(name);
    }
    return out.sort((a, b) => a.localeCompare(b));
  }, [cities, taxonomy]);

  const stateObj = useMemo(
    () => taxonomy.find((s) => s.name === state),
    [taxonomy, state],
  );
  const cityOptions = useMemo(
    () => (stateObj?.cities || []).map((c) => c.name),
    [stateObj],
  );
  const locationOptions = useMemo(
    () => {
      const c = (stateObj?.cities || []).find((x) => x.name === city);
      return c?.locations || [];
    },
    [stateObj, city],
  );

  /* ---------------- query -> slug ---------------- */

  /** Exact match wins; otherwise the first city that contains the query. */
  const resolveCity = (text) => {
    const q = text.trim().toLowerCase();
    if (!q) return null;
    const exact = flatCities.find((c) => String(c).toLowerCase() === q);
    if (exact) return exact;
    return flatCities.find((c) =>
      String(c).toLowerCase().includes(q),
    );
  };

  /** /category/city/area - the area segment is only valid under a city. */
  const listingHref = (cat, cityName, area) =>
    area ? `/${cat}/${slugify(cityName)}/${slugify(area)}` : `/${cat}/${slugify(cityName)}`;

  /**
   * Mark the destination as a search result.
   *
   * The listing page uses this to decide whether to show the admin-only Edit
   * action on each ad row. It is added for everyone; the button itself only
   * renders for a logged-in admin.
   */
  const searchHref = (path) =>
    `${path}${path.includes("?") ? "&" : "?"}from=search`;

  const go = (e) => {
    e?.preventDefault?.();

    // A city is picked: go straight to that listing, narrowed to the area if
    // one was chosen.
    if (city) {
      const cat = category || "call-girls";
      navigate(() => router.push(searchHref(listingHref(cat, city, location))));
      setOpen(false);
      return;
    }

    // Free-text query: resolve it to a city when we can. An area is only
    // applied if it actually belongs to the city we resolved to, otherwise the
    // URL would point at a locality that does not exist there.
    const hit = resolveCity(query);
    if (hit) {
      const cat = category || "call-girls";
      const areas = (stateObj?.cities || []).find((c) => c.name === hit)?.locations || [];
      const area = location && areas.includes(location) ? location : "";
      navigate(() => router.push(searchHref(listingHref(cat, hit, area))));
      setOpen(false);
      return;
    }

    // A state was picked with no city: land on the category page so the
    // visitor can then choose a city.
    if (state) {
      navigate(() => router.push(searchHref(`/${category || "call-girls"}`)));
      setOpen(false);
      return;
    }

    // Nothing usable: go to the category listing.
    navigate(() => router.push(searchHref(`/${category || "call-girls"}`)));
    setOpen(false);
  };

  const reset = () => {
    setQuery("");
    setCategory("");
    setState("");
    setCity("");
    setLocation("");
  };

  /**
   * Quick city suggestions for the sheet.
   *
   * Declared above the `variant === "inline"` early return on purpose. This one
   * component renders as both the inline hero bar and the bottom sheet, so every
   * hook has to run on every render regardless of variant - a useMemo below the
   * early return gave the two paths different hook counts.
   */
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return flatCities.slice(0, 12);
    return flatCities.filter((c) => String(c).toLowerCase().includes(q)).slice(0, 12);
  }, [query, flatCities]);

  /* ---------------- inline (hero + desktop header) ---------------- */

  if (variant === "inline") {
    return (
      <form onSubmit={go} role="search" className={cn("w-full", className)}>
        <label htmlFor="site-search" className="sr-only">
          Search by city, name or interest
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <input
              id="site-search"
              ref={inputRef}
              list="site-search-cities"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by city, name or interest"
              autoComplete="off"
              className="h-12 w-full rounded-[10px] border border-hairline bg-white pl-10 pr-3 text-[14px] text-ink-900 shadow-sm outline-none transition-shadow placeholder:text-ink-400 focus:border-brand-500 focus:shadow-[0_0_0_3px_var(--color-brand-100)]"
            />
            <datalist id="site-search-cities">
              {flatCities.slice(0, 400).map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            className={buttonClasses("primary", "lg", "sm:w-40")}
          >
            <PendingIcon pending={pending} />
            {pending ? "Searching…" : "Search"}
          </button>
        </div>
      </form>
    );
  }

  /* ---------------- bottom sheet (mobile) ---------------- */

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Search profiles"
      description="Search by city, or browse a category."
      size="md"
    >
      <form onSubmit={go} role="search" className="space-y-4">
        <div className="relative">
          <label htmlFor="sheet-search" className="sr-only">
            Search by city
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            id="sheet-search"
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by city…"
            autoComplete="off"
            className="h-12 w-full rounded-[10px] border border-hairline bg-white pl-10 pr-3 text-[15px] text-ink-900 outline-none transition-shadow placeholder:text-ink-400 focus:border-brand-500 focus:shadow-[0_0_0_3px_var(--color-brand-100)]"
          />
        </div>

        {/* Quick city suggestions, so a one-tap search is always available. */}
        <ul className="flex flex-wrap gap-2">
          {suggestions.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => {
                  setCity(c);
                  setQuery(c);
                  setLocation("");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline px-3.5 text-[13px] font-semibold text-ink-600 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
              >
                <MapPin className="size-3.5" aria-hidden="true" />
                {c}
              </button>
            </li>
          ))}
          {!suggestions.length ? (
            <li className="text-[13px] text-ink-400">
              No city matches “{query}”.
            </li>
          ) : null}
        </ul>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sheet-category"
              className="mb-1.5 block text-[13px] font-semibold text-ink-700"
            >
              Category
            </label>
            <Select
              id="sheet-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={PUBLIC_CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))}
              placeholder="All categories"
            />
          </div>

          <div>
            <label
              htmlFor="sheet-state"
              className="mb-1.5 block text-[13px] font-semibold text-ink-700"
            >
              State
            </label>
            <Select
              id="sheet-state"
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setCity("");
                setLocation("");
              }}
              options={taxonomy.map((s) => ({ value: s.name, label: s.name }))}
              placeholder="All states"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="sheet-city"
              className="mb-1.5 block text-[13px] font-semibold text-ink-700"
            >
              City
            </label>
            <Select
              id="sheet-city"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setLocation("");
              }}
              options={cityOptions.map((c) => ({ value: c, label: c }))}
              placeholder={state ? "All cities" : "Select a state first"}
              disabled={!state}
            />
          </div>

          {locationOptions.length ? (
            <div className="sm:col-span-2">
              <label
                htmlFor="sheet-location"
                className="mb-1.5 block text-[13px] font-semibold text-ink-700"
              >
                Area / locality
              </label>
              <Select
                id="sheet-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                options={locationOptions.map((l) => ({ value: l, label: l }))}
                placeholder="Whole city"
              />
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className={buttonClasses("secondary", "md", "w-full sm:flex-1")}
          >
            <X className="size-4" aria-hidden="true" />
            Reset
          </button>
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            className={buttonClasses("primary", "md", "w-full sm:flex-1")}
          >
            <PendingIcon pending={pending}>
              <Search className="size-4" aria-hidden="true" />
            </PendingIcon>
            {pending ? "Searching…" : "Search"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
