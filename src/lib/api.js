import { cache } from "react";
import { unstable_cache } from "next/cache";
import { API_ENDPOINTS } from "./apiConfig";

/**
 * Server-side data layer.
 *
 * Everything here runs on the server only (RSC / ISR). The Next.js fetch cache
 * means a cold backend response is paid once per revalidation window instead of
 * once per request - the React app paid it on every page view.
 *
 * Revalidation budgets mirror the TTLs the Redux cache used in the React app:
 *   states/cities/locations 24h · products 5m · search 2m · myAds 30s
 */

const REVALIDATE = {
  /**
   * The state/city taxonomy is admin-editable (adding a city, or flagging one
   * as top) and the home page reads it. Caching it for 24h meant a city an
   * admin had just marked top did not appear on the home page for up to a day.
   * 5m matches the other admin-authored data below and still collapses to a
   * single refetch per window, not one per request.
   */
  states: 60 * 5, // 5m
  topCities: 60 * 5, // 5m
  search: 60 * 2, // 2m
  products: 60 * 5, // 5m
  seo: 60 * 60, // 1h
  banner: 60 * 5, // 5m
};

/**
 * Absolute URL for a path, so Next caches it across serverless invocations.
 * Reads API_BASE_URL (server-only) rather than the default export constant, so
 * repointing the backend in the environment is the single source of truth.
 */
function abs(url) {
  if (url.startsWith("http")) return url;
  const base = (
    process.env.API_BASE_URL ||
    "https://hiremyescortbackend-production.up.railway.app"
  ).replace(/\/$/, "");
  return `${base}${url.startsWith("/") ? url : `/${url}`}`;
}

/**
 * Fetch JSON and keep the status alongside it.
 *
 * `getJSON` below throws the status away, which is fine for list endpoints that
 * treat every failure as "no data". The single-ad lookup needs to tell an ad
 * that genuinely does not exist (JSON 404 from the backend) apart from an
 * endpoint the deployed backend does not have yet (Express's HTML 404), because
 * only the second case should fall back to the catalogue.
 */
async function getJSONResult(url, { revalidate = 60, tag } = {}) {
  try {
    const res = await fetch(abs(url), {
      headers: { Accept: "application/json" },
      next: tag
        ? { revalidate, tags: [tag] }
        : { revalidate },
    });
    const data = res.ok ? await res.json().catch(() => null) : null;
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    // Never let a backend hiccup take the page down.
    console.error(`[api] ${url} failed:`, err?.message);
    return { ok: false, status: 0, data: null };
  }
}

async function getJSON(url, options) {
  const { data } = await getJSONResult(url, options);
  return data;
}

/* ------------------------------------------------------------------ *
 * Location
 * ------------------------------------------------------------------ */

/**
 * GET /api/v1/location/states
 * -> { success, states: [{ _id, name, cities: [{ _id, name, isTopCity, locations: [{_id,name}] }] }] }
 * request-scoped memo: many components on one page share one call.
 */
export const getStates = cache(async () => {
  const data = await getJSON(API_ENDPOINTS.GET_STATES, {
    revalidate: REVALIDATE.states,
    tag: "states",
  });
  return {
    states: data?.states || [],
    raw: data,
  };
});

/** Flat, sorted list of every city with its state. Used by footers/cover-ups. */
export const getAllCities = cache(async () => {
  const { states } = await getStates();
  return states
    .flatMap((state) =>
      (state.cities || []).map((city) => ({
        name: city.name,
        stateName: state.name,
        stateId: state._id,
        isTopCity: Boolean(city.isTopCity),
      })),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
});

/** All cities + all locations, for the filter drawer. */
export const getAllLocations = cache(async () => {
  const { states } = await getStates();
  return states.flatMap((state) =>
    (state.cities || []).map((city) => ({
      city: city.name,
      state: state.name,
      locations: (city.locations || []).map((l) =>
        typeof l === "string" ? l : l?.name,
      ).filter(Boolean),
    })),
  );
});

/** Cities in a state (display names, sorted). */
export async function getCityNames(stateName) {
  const { states } = await getStates();
  const state = states.find(
    (s) => s.name.toLowerCase() === String(stateName || "").toLowerCase(),
  );
  return (state?.cities || []).map((c) => c.name);
}

/** Reverse lookup: which state contains this city? */
export async function getStateForCity(cityName) {
  const { states } = await getStates();
  const target = String(cityName || "").toLowerCase().trim();
  return (
    states.find((s) =>
      (s.cities || []).some(
        (c) => String(c.name).toLowerCase().trim() === target,
      ),
    )?.name || ""
  );
}

/** Locations inside a city. */
export async function getLocationNames(stateName, cityName) {
  const { states } = await getStates();
  const state = states.find(
    (s) => s.name.toLowerCase() === String(stateName || "").toLowerCase(),
  );
  const city = (state?.cities || []).find(
    (c) => String(c.name).toLowerCase().trim() === String(cityName || "").toLowerCase(),
  );
  return (city?.locations || [])
    .map((l) => (typeof l === "string" ? l : l?.name))
    .filter(Boolean);
}

/* ------------------------------------------------------------------ *
 * Top cities
 * ------------------------------------------------------------------ */

/** GET /api/v1/location/top-cities -> { success, topCities: [{ _id, name, stateName }] } */
export const getTopCities = cache(async () => {
  const data = await getJSON(API_ENDPOINTS.TOP_CITIES, {
    revalidate: REVALIDATE.topCities,
    tag: "top-cities",
  });
  return data?.topCities || [];
});

/** GET /api/v1/location/top-cities-by-state?stateName= */
export const getTopCitiesByState = cache(async (stateName) => {
  if (!stateName) return [];
  const data = await getJSON(
    `${API_ENDPOINTS.GET_TOP_CITIES_BY_STATE(encodeURIComponent(stateName))}`,
    { revalidate: REVALIDATE.topCities, tag: `top-cities-${stateName}` },
  );
  return data?.topCities || [];
});

/* ------------------------------------------------------------------ *
 * Ads
 * ------------------------------------------------------------------ */

/**
 * GET /api/v1/product/search?category&city&location&page&limit
 * -> { success, products, count, total, page, limit, filters }
 *
 * The backend sorts premium -> golden -> free, with expired ads after every
 * live ad, so the result arrives in the order the grid should render.
 */
export async function searchProducts({
  category = "",
  city = "",
  location = "",
  state = "",
  adType = "",
  ageMin = "",
  ageMax = "",
  search = "",
  hasPhotos = "",
  page = 1,
  limit = 10,
} = {}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (city) params.set("city", city);
  if (location) params.set("location", location);
  if (state) params.set("state", state);
  if (adType) params.set("adType", adType);
  if (ageMin !== "" && ageMin != null) params.set("ageMin", String(ageMin));
  if (ageMax !== "" && ageMax != null) params.set("ageMax", String(ageMax));
  if (search) params.set("search", search);
  if (hasPhotos) params.set("hasPhotos", hasPhotos);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const data = await getJSON(`${API_ENDPOINTS.SEARCH_PRODUCTS}?${params}`, {
    // Every distinct filter combination is its own URL, so a shared cache entry
    // can never leak one filter's results into another's.
    revalidate: REVALIDATE.search,
    tag: "ads",
  });

  return {
    products: data?.products || [],
    total: data?.total ?? (data?.products?.length || 0),
    count: data?.count ?? 0,
    page: data?.page ?? page,
    limit: data?.limit ?? limit,
    /** False when the backend had to fall back to a loose city/state match. */
    exactMatch: data?.exactMatch !== false,
  };
}

/**
 * GET /api/v1/product/getallproducts
 *
 * The sitemap still needs every ad's category/city to decide which listing
 * pages exist, so the catalogue is still fetched - but only the handful of
 * fields that decision uses is cached.
 *
 * Why the slim copy: the full catalogue is now ~4.6 MB. Next.js refuses to
 * store a single `unstable_cache` entry over 2 MB, so caching the complete
 * product objects failed on every request with:
 *
 *   Failed to set Next.js data cache for unstable_cache ... items over 2MB
 *   can not be cached (4628552 bytes)
 *
 * The cache therefore never held anything: the index was rebuilt constantly,
 * and a stale/empty build could 404 an ad that was already approved. Reducing
 * the cached shape to the sitemap fields keeps the entry far below the limit.
 * Detail pages no longer read this index at all; they use the single-ad
 * endpoint below, so they never pay for the full catalogue.
 *
 * Live ads and expired ads reach this list. Live means `status: "approved"`,
 * `isExpired: false`, and both `approvalDate` and `expiryDate` set; expired ads
 * are included with their photos and contact details already stripped by the
 * backend so their detail pages keep resolving. A pending or rejected ad is
 * absent by design and its detail page 404s.
 */
const getCatalogueSlim = unstable_cache(
  async () => {
    /*
     * revalidate: 0 deliberately. The large response must not become a
     * data-cache entry of its own; the outer unstable_cache holds the small
     * mapped result instead.
     */
    const data = await getJSON(API_ENDPOINTS.GET_ALL_PRODUCTS, { revalidate: 0 });
    return (data?.products || []).map((p) => ({
      _id: p?._id,
      category: p?.category,
      city: p?.city,
      location: p?.location,
      createdAt: p?.createdAt,
      updatedAt: p?.updatedAt,
    }));
  },
  ["product-index-slim", abs(API_ENDPOINTS.GET_ALL_PRODUCTS)],
  { revalidate: REVALIDATE.products, tags: ["ads"] },
);

async function getProductIndex() {
  const all = await getCatalogueSlim();
  const byId = new Map();
  for (const p of all) if (p?._id) byId.set(String(p._id), p);
  return { byId, all };
}

export { getProductIndex };

/**
 * Resolve a single ad by id or title slug for the detail page.
 *
 * GET /api/v1/product/:idOrSlug returns exactly one ad, which is both cheaper
 * than indexing a 4.6 MB catalogue and immune to the cache-size failure above.
 *
 * If the deployed backend predates that endpoint it answers with Express's HTML
 * 404 (so `data` is null). Only then do we fall back to the catalogue, fetched
 * uncached so a freshly approved ad cannot be hidden by a stale index. A JSON
 * 404 from the endpoint is a real "not found" (pending, rejected or deleted)
 * and must not trigger a 4.6 MB download.
 */
export async function getProductById(id) {
  if (!id) return null;

  const direct = await getJSONResult(API_ENDPOINTS.GET_PRODUCT(id), {
    revalidate: REVALIDATE.products,
    tag: `product-${id}`,
  });

  if (direct.ok && direct.data?.product) return direct.data.product;

  // Real answer from a backend that has the endpoint: the ad is not public.
  if (direct.status === 404 && direct.data?.success === false) return null;

  // Older backend (HTML 404) or a transient failure: use the catalogue once.
  const data = await getJSON(API_ENDPOINTS.GET_ALL_PRODUCTS, { revalidate: 0 });
  return (
    (data?.products || []).find(
      (p) => String(p?._id) === String(id) || p?.slug === String(id),
    ) || null
  );
}

/**
 * Related ads in the same city. Matches the React app's
 * search?city=<city>&limit=100 then filters out the current ad.
 */
export async function getRelatedProducts(product, { limit = 12 } = {}) {
  if (!product) return [];
  const { products } = await searchProducts({
    city: product.city,
    page: 1,
    limit: 100,
  });
  return products.filter((p) => String(p._id) !== String(product._id)).slice(0, limit);
}

/* ------------------------------------------------------------------ *
 * Top-city tiles
 * ------------------------------------------------------------------ */


/**
 * Cities an admin has marked as top, with the tile image shown on the home page.
 *
 * Membership requires both the `isTopCity` flag and an image. The backend
 * enforces that too - `toggleTopCity` refuses to set the flag without a photo
 * and clears the flag if the photo is removed - so this filter is a belt-and-
 * braces guard rather than the only line of defence.
 *
 * The image lives on the city document (`city.image`) and comes back with
 * GET /api/v1/location/states, which is already cached for this page, so this
 * costs no extra requests.
 */
export async function getTopCityTiles({ withImageOnly = true } = {}) {
  const { states } = await getStates().catch(() => ({ states: [] }));

  const tiles = states
    .flatMap((state) =>
      (state.cities || [])
        .filter((city) => city.isTopCity)
        .map((city) => ({
          name: city.name,
          stateName: state.name,
          cityId: city._id,
          imageUrl: city.image || "",
        })),
    );

  const ready = withImageOnly
    ? tiles.filter((t) => t.imageUrl)
    : tiles;

  return ready.sort((a, b) => a.name.localeCompare(b.name));
}

/* ------------------------------------------------------------------ *
 * SEO records
 * ------------------------------------------------------------------ */

/**
 * GET /api/v1/seo?category&state&city&location
 * -> { success, seo: { title, description, keywords, linkTag, htmlSnippet } }
 *
 * The backend resolves the most specific record. An empty title means "no
 * record" and the caller falls back to generated copy.
 */
export async function getSeoRecord({ category = "", state = "", city = "", location = "" } = {}) {
  if (!category) return null;
  const params = new URLSearchParams();
  params.set("category", category);
  if (state) params.set("state", state);
  if (city) params.set("city", city);
  if (location) params.set("location", location);

  const data = await getJSON(`${API_ENDPOINTS.GET_SEO_DATA}?${params}`, {
    revalidate: REVALIDATE.seo,
    tag: `seo-${category}-${state}-${city}-${location}`,
  });

  const seo = data?.seo;
  if (!seo || !seo.title || !String(seo.title).trim()) return null;
  return seo;
}

/* ------------------------------------------------------------------ *
 * Banners
 * ------------------------------------------------------------------ */

/**
 * GET /api/v1/banner?category&state&city&location
 * -> { success, banner: { imageUrl, callNumber, whatsappNumber } | null }
 * Backend resolution order: location > city > category.
 */
export async function getBanner({ category = "", state = "", city = "", location = "" } = {}) {
  if (!category) return null;
  const params = new URLSearchParams();
  params.set("category", category);
  if (state) params.set("state", state);
  if (city) params.set("city", city);
  if (location) params.set("location", location);

  const data = await getJSON(`${API_ENDPOINTS.BANNER_GET}?${params}`, {
    revalidate: REVALIDATE.banner,
    tag: `banner-${category}-${state}-${city}-${location}`,
  });
  return data?.banner || null;
}

export { REVALIDATE };
