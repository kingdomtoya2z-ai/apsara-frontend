import { API_ENDPOINTS } from "./apiConfig";

/**
 * Browser-safe location fetcher.
 *
 * `src/lib/api.js` is the RSC/ISR layer: every call passes
 * `next: { revalidate, tags }`, which Next only honours on the server. Importing
 * it from a "use client" file silently drops the cache and bundles the whole
 * server layer into the bundle, so client components use this instead.
 *
 * /api/v1/location/states is ~90 KB. Callers hold the result in component state
 * for the life of the page, so it is fetched at most once per mount.
 */
export async function fetchStatesClient() {
  try {
    const res = await fetch(API_ENDPOINTS.GET_STATES, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data?.states || [];
  } catch {
    return [];
  }
}
