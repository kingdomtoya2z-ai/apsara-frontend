"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, SearchX, X } from "lucide-react";
import { PUBLIC_CATEGORIES } from "@/lib/categories";
import { slugify } from "@/lib/slug";
import {
  sortByAdType,
  sortByNewest,
  QUICK_AD_TYPES,
  AGE_BANDS,
  AGE_BAND_LABELS,
} from "@/lib/adSort";
import { cn, formatNumber } from "@/lib/utils";
import { Select, Chip, Input } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { buttonClasses, LinkButton } from "@/components/ui/Button";
import { AdGrid } from "@/components/ads/AdCard";
import { EmptyState } from "@/components/ui/States";
import { usePendingAction, PendingIcon } from "@/components/ui/Pending";

/**
 * Listing filters.
 *
 * The backend /api/v1/product/search accepts exactly three filters
 * (category, city, location) plus pagination, so state/city/location/category
 * are pushed into the URL and executed on the server. The extra quick filters
 * (photos, ad type, sort) are applied to the current page of results in the
 * browser and are labelled as such - no backend change is involved.
 */

const QUICK = {
  withPhotos: "withPhotos",
  adType: "adType", // free | golden | premium
  sort: "sort", // latest | premium
};

/**
 * Listing filters write to the PATH, not to query params.
 *
 * The listing query is driven entirely by the route
 * (`/{category}/{city}/{location}`), so pushing `?state=Delhi` changed nothing -
 * the page only ever read `?page`. Filters now navigate to the matching slug
 * URL, which also keeps every filtered view a real, crawlable, shareable page
 * instead of an unindexable query string.
 *
 * The `quick` flag marks the client-side refinements (photos, ad type, age,
 * sort), which genuinely are per-page toggles and stay in the query string.
 */
export function useFilterParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const setQueryParam = useCallback(
    (patch) => {
      const next = new URLSearchParams(params.toString());
      Object.entries(patch).forEach(([k, v]) => {
        if (v === "" || v == null) next.delete(k);
        else next.set(k, String(v));
      });
      next.delete("page");
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  /**
   * Apply location filters by navigating to the canonical slug URL.
   *
   * `slugify` was used here without being imported, so every Apply threw a
   * ReferenceError before `router.push` was ever reached. That is why the
   * Category / State / City / Area selects looked completely inert.
   *
   * @param {{state?:string, city?:string, location?:string, category?:string, q?:string}} sel
   * @param {string} currentCategory slug of the category the page is already on
   */
  const applyFilters = useCallback(
    (sel, currentCategory) => {
      const cat = sel.category || currentCategory || "call-girls";
      const parts = [cat];
      if (sel.city) {
        parts.push(slugify(sel.city));
        if (sel.location) parts.push(slugify(sel.location));
      }
      const target = `/${parts.join("/")}`;

      // Preserve a keyword the backend cannot filter on, as a hint only.
      const next = new URLSearchParams();
      if (sel.q) next.set("q", sel.q);
      // A location filter applied to search results is still a search, so keep
      // the admin Edit action available instead of dropping the marker.
      if (params.get("from") === "search") next.set("from", "search");
      const qs = next.toString();

      router.push(target + (qs ? `?${qs}` : ""), { scroll: false });
    },
    [router, params],
  );

  /** Reset location filters: back to the bare category page. */
  const clearFilters = useCallback(
    (currentCategory) => {
      const cat = currentCategory || "call-girls";
      router.push(`/${cat}`, { scroll: false });
    },
    [router],
  );

  return { params, update: setQueryParam, applyFilters, clearFilters };
}

/* ------------------------------------------------------------------ *
 * Filter sheet / sidebar body
 * ------------------------------------------------------------------ */

/**
 * Shared filter form used by both the desktop panel and the mobile sheet.
 *
 * The full taxonomy (all states with their cities and areas) is passed in, so
 * state -> city -> area cascades instantly in the browser. Previously the page
 * passed only the cities of the state currently in the URL, so choosing a new
 * state left the City dropdown showing the previous state's cities.
 */
function FilterBody({ taxonomy, value, onApply, onReset }) {
  const [state, setState] = useState(value.state || "");
  const [city, setCity] = useState(value.city || "");
  const [location, setLocation] = useState(value.location || "");
  const [category, setCategory] = useState(value.category || "");
  const [q, setQ] = useState(value.q || "");
  // Apply navigates, so the button stays busy until the new route commits.
  const { pending, navigate } = usePendingAction();

  // The desktop FilterPanel stays mounted across navigations, while `value`
  // arrives fresh from the server each time. Without this, "Clear All" (or a
  // breadcrumb / sibling-city link) would change the results while the panel
  // still showed the previous selection.
  useEffect(() => {
    setState(value.state || "");
    setCity(value.city || "");
    setLocation(value.location || "");
    setCategory(value.category || "");
    setQ(value.q || "");
  }, [value.state, value.city, value.location, value.category, value.q]);

  // City and area options cascade from the chosen state / city. Both come out
  // of the full taxonomy, so switching state repopulates the city list without
  // waiting for a navigation.
  const stateObj = taxonomy.find((s) => s.name === state);
  const cityChoices = useMemo(
    () =>
      stateObj
        ? stateObj.cities.map((c) => ({ value: c.name, label: c.name }))
        : [],
    [stateObj],
  );
  const cityObj = stateObj?.cities.find((c) => c.name === city);
  const locationChoices = useMemo(
    () => (cityObj?.locations || []).map((l) => ({ value: l, label: l })),
    [cityObj],
  );

  return (
    <div className="space-y-4">
      <Field label="Keyword" hint="Search inside titles and descriptions">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search profiles…"
          type="search"
        />
      </Field>

      <Field label="Category">
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={PUBLIC_CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))}
          placeholder="All categories"
        />
      </Field>

      <Field label="State">
        <Select
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setCity("");
            setLocation("");
          }}
          options={taxonomy.map((s) => ({ value: s.name, label: s.name }))}
          placeholder="All states"
        />
      </Field>

      <Field label="City">
        <Select
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setLocation("");
          }}
          options={cityChoices}
          placeholder={state ? "All cities" : "Select a state first"}
          disabled={!state || !cityChoices.length}
        />
      </Field>

      <Field label="Area / Locality" hint="Optional">
        <Select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          options={locationChoices}
          placeholder="Whole city"
          disabled={!city || !locationChoices.length}
        />
      </Field>

      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={onReset}
          className={buttonClasses("secondary", "md", "w-full sm:flex-1")}
        >
          Clear All
        </button>
        <button
          type="button"
          disabled={pending}
          aria-busy={pending || undefined}
          onClick={() =>
            navigate(() => onApply({ q, category, state, city, location }))
          }
          className={buttonClasses("primary", "md", "w-full sm:flex-1")}
        >
          <PendingIcon pending={pending} />
          {pending ? "Applying…" : "Apply Filters"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink-700">{label}</p>
      {children}
      {hint ? <p className="mt-1 text-[11.5px] text-ink-400">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Client-side refinement of the current result page
 * ------------------------------------------------------------------ */

/**
 * Sorts the current result page according to the order the visitor picked.
 *
 * FILTERING deliberately does not happen here. The quick filters are executed by
 * /api/v1/product/search, so `products` is already the filtered set and the
 * total beside the filter is the real total. Filtering a second time in the
 * browser was both redundant and wrong: it only ever saw the twelve results on
 * screen, and because the endpoint sorts premium-first, page one is almost
 * entirely premium - so choosing "Free" produced an empty page and looked
 * broken.
 *
 * Ordering is the one thing worth doing on the client, because it is a pure
 * re-ordering of results that are already correct: the server's default is
 * premium, then golden, then free, and an explicit choice of "Latest first"
 * overrides it.
 */
function useRefinedProducts(products) {
  const { params } = useFilterParams();
  const withPhotos = params.get(QUICK.withPhotos) === "1";
  const adType = QUICK_AD_TYPES.has(params.get(QUICK.adType))
    ? params.get(QUICK.adType)
    : "";
  // Premium-first is the default, matching the server and every other grid.
  const sort = params.get(QUICK.sort) === "latest" ? "latest" : "premium";
  const ageBand = AGE_BANDS[params.get("age")] ? params.get("age") : "";

  const refined = useMemo(
    () => (sort === "latest" ? sortByNewest(products) : sortByAdType(products)),
    [products, sort],
  );

  return {
    refined,
    withPhotos,
    adType,
    sort,
    ageBand,
    refining: Boolean(withPhotos || adType || ageBand || params.get("q")),
  };
}

export function QuickFilters({ total, className }) {
  const { params, update } = useFilterParams();
  const withPhotos = params.get(QUICK.withPhotos) === "1";
  const adType = params.get(QUICK.adType) || "";
  const sort = params.get(QUICK.sort) || "premium";
  const ageBand = params.get("age") || "";
  const refining = Boolean(withPhotos || adType || ageBand);

  return (
    <div className={className}>
      {/*
        Every quick filter - With Photos, the ad-type chips, the age bands and
        the sort select - lives in this one wrapper, so hiding the wrapper hides
        the whole bar on phones.

        The result count below it stays visible: it is not a control, and it is
        the only thing on a phone that tells you how many listings came back.

        Below `md` there is no filtering at all - neither this bar nor the
        filter sheet, which is hidden at the same breakpoint. Phones navigate by
        city and category from the other entry points instead.
      */}
      <div className="hidden flex-wrap items-center gap-2 md:flex">
        <Chip
          active={withPhotos}
          onClick={() =>
            update({ [QUICK.withPhotos]: withPhotos ? "" : "1" })
          }
          aria-label="Show only profiles with photos"
        >
          With Photos
        </Chip>

        {["premium", "golden", "free"].map((t) => (
          <Chip
            key={t}
            active={adType === t}
            onClick={() =>
              update({ [QUICK.adType]: adType === t ? "" : t })
            }
          >
            {t === "premium" ? "Premium" : t === "golden" ? "Golden" : "Free"}
          </Chip>
        ))}

        <span className="mx-1 hidden h-5 w-px bg-hairline sm:block" />

        {AGE_BAND_LABELS.map((label) => (
          <Chip
            key={label}
            active={ageBand === label}
            onClick={() =>
              update({ age: ageBand === label ? "" : label })
            }
          >
            {label}
          </Chip>
        ))}

        {refining ? (
          <button
            type="button"
            onClick={() =>
              update(
                { [QUICK.withPhotos]: "", [QUICK.adType]: "", age: "" },
              )
            }
            className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-semibold text-ink-500 underline-offset-2 transition-colors hover:text-ink-900 hover:underline"
          >
            <X className="size-3.5" aria-hidden="true" />
            Clear
          </button>
        ) : null}

        <div className="ml-auto flex items-center gap-2">
          <label
            htmlFor="sort-select"
            className="text-[12.5px] font-semibold text-ink-500"
          >
            Sort
          </label>
          <Select
            id="sort-select"
            className="h-9 w-auto min-w-[150px] text-[12.5px]"
            value={sort}
            onChange={(e) =>
              update({
                [QUICK.sort]:
                  e.target.value === "premium" ? "" : e.target.value,
              })
            }
            options={[
              { value: "premium", label: "Premium first" },
              { value: "latest", label: "Latest first" },
            ]}
          />
        </div>
      </div>

      <p className="mt-3.5 text-[13px] text-ink-500">
        {refining
          ? `${formatNumber(total)} ${total === 1 ? "profile matches" : "profiles match"} your filters.`
          : `${formatNumber(total)} ${total === 1 ? "profile" : "profiles"} found.`}
      </p>
    </div>
  );
}

/**
 * The results grid, filtered by the quick-filter state in the URL.
 *
 * This is the piece that was missing. `QuickFilters` computed the refined list
 * but only used it to print "N of M profiles match" - the grid rendered the
 * untouched `products` array, so With Photos, Premium/Golden/Free, the age
 * bands and Sort changed a sentence and nothing else. Filtering has to happen
 * where the cards are drawn.
 *
 * Both this and `QuickFilters` read the same URL params, so the chips and the
 * grid can never disagree about what is active.
 */
export function RefinedAdGrid({ products, total, emptyLabel, adminEdit = false }) {
  const { refined, sort, refining } = useRefinedProducts(products);
  const { update } = useFilterParams();

  const clearAll = () =>
    update({
      [QUICK.withPhotos]: "",
      [QUICK.adType]: "",
      age: "",
      q: "",
    });

  // With the filters executed server-side, an empty page under an active filter
  // means no ad in the whole result set matches - not that this page happened
  // to contain none. The wording reflects that, and offers the way out.
  if (!refined.length && refining) {
    return (
      <EmptyState
        icon={Filter}
        title="No profiles match these filters"
        description="Nothing in this category and city matches the filters you picked. Try loosening them."
        action={
          <button
            type="button"
            onClick={clearAll}
            className={buttonClasses("secondary", "md")}
          >
            Clear filters
          </button>
        }
      />
    );
  }

  if (!products.length) {
    return (
      <EmptyState
        icon={SearchX}
        title="No profiles found"
        description={
          emptyLabel
            ? `There are no listings in ${emptyLabel} at the moment. Try a nearby area, or browse another city.`
            : "There are no listings here at the moment. Try another city, or post the first ad yourself."
        }
        action={
          <LinkButton href="/call-girls" variant="secondary">
            Browse all ads
          </LinkButton>
        }
      />
    );
  }

  return (
    <>
      {/*
        Only a confirmation now. The count is the server's, so there is nothing
        to contrast it against - the old "N of M on this page" wording described
        client-side filtering that no longer happens.
      */}
      {refining ? (
        <p className="mb-4 rounded-[10px] border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-[12.5px] text-brand-800">
          <strong className="font-semibold">{formatNumber(total)}</strong>{" "}
          {total === 1 ? "profile matches" : "profiles match"} your filters
          {sort === "latest" ? ", newest first" : ", premium first"}.
        </p>
      ) : null}
      {/* "Latest first" has already ordered the list, so the grid must not
          re-apply the default premium-first order on top of it. */}
      <AdGrid
        products={refined}
        order={sort === "latest" ? "none" : "adType"}
        adminEdit={adminEdit}
      />
    </>
  );
}

/* ------------------------------------------------------------------ *
 * Mobile sheet trigger
 * ------------------------------------------------------------------ */

export function FilterSheet({ taxonomy, value, resultCount, currentCategory }) {
  const [open, setOpen] = useState(false);
  const { applyFilters, clearFilters } = useFilterParams();

  const activeCount = ["state", "city", "location", "category", "q"].filter(
    (k) => value[k],
  ).length;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        /*
         * Hidden on phones, so the filter UI is tablet-and-up only: `hidden`
         * below `md`, the sheet from `md` up, and the sidebar rail at `xl`.
         * On a phone the trigger was a full-width button sitting above the
         * results, pushing the first row of ads below the fold.
         */
        className={buttonClasses("secondary", "md", "hidden w-full md:inline-flex xl:hidden")}
        aria-expanded={open}
      >
        <Filter className="size-4" aria-hidden="true" />
        Filters
        {activeCount ? (
          <span className="ml-1 grid size-5 place-items-center rounded-full bg-brand-500 text-[11px] font-bold text-ink-900">
            {activeCount}
          </span>
        ) : null}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        description={`${formatNumber(resultCount)} profiles found`}
        size="md"
      >
        <FilterBody
          taxonomy={taxonomy}
          value={value}
          onApply={(sel) => {
            applyFilters(sel, currentCategory);
            setOpen(false);
          }}
          onReset={() => {
            clearFilters(currentCategory);
            setOpen(false);
          }}
        />
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------ *
 * Desktop filter panel
 * ------------------------------------------------------------------ */

export function FilterPanel({ taxonomy, value, resultCount, currentCategory }) {
  const { applyFilters, clearFilters } = useFilterParams();

  return (
    <aside
      className="surface sticky top-28 hidden self-start p-5 xl:block"
      aria-label="Search filters"
    >
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-900">
        <Filter className="size-4 text-brand-500" aria-hidden="true" />
        Filters
      </h2>
      <p className="mt-1 text-[12px] text-ink-500">
        {formatNumber(resultCount)} profiles found
      </p>

      <div className="mt-4">
        <FilterBody
          taxonomy={taxonomy}
          value={value}
          onApply={(sel) => applyFilters(sel, currentCategory)}
          onReset={() => clearFilters(currentCategory)}
        />
      </div>
    </aside>
  );
}

