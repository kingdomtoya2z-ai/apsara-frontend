/**
 * Ad ordering.
 *
 * Every grid of ads on the site is ordered premium first, then golden, then
 * free. That is the order a visitor wants: paid placements are the ones they
 * are most likely to be able to contact, and burying them under free ads made
 * the listings look thin.
 *
 * It lives here, and is applied inside `AdGrid`, so it cannot be forgotten at
 * one of the three call sites. `AdGrid` is a server component, so the HTML
 * arrives already ordered - the ordering does not depend on JavaScript
 * running.
 */

import { isExpiredAd } from "./adRules";

/** Lower sorts first. Unknown/missing adType is treated as free. */
export const AD_TYPE_RANK = { premium: 0, golden: 1, free: 2 };

export const AD_TYPE_ORDER = ["premium", "golden", "free"];

const FALLBACK_RANK = AD_TYPE_RANK.free;

export function adTypeRank(product) {
  return AD_TYPE_RANK[product?.adType] ?? FALLBACK_RANK;
}

/** Expired ads always sort after live ones, whichever order the visitor picks. */
const expiredRank = (product) => (isExpiredAd(product) ? 1 : 0);

/**
 * Premium, then golden, then free; expired ads after all of them.
 *
 * Returns a new array. Callers hand this server-owned arrays, and sorting one in
 * place would reorder the caller's own reference.
 */
export function sortByAdType(products) {
  return [...(products || [])].sort(
    (a, b) =>
      expiredRank(a) - expiredRank(b) || adTypeRank(a) - adTypeRank(b),
  );
}

/**
 * Newest first, but still with expired ads last. "Latest first" is a re-order of
 * the current page, not permission for an expired ad to jump above a live one.
 * Also returns a new array.
 */
export function sortByNewest(products) {
  return [...(products || [])].sort(
    (a, b) =>
      expiredRank(a) - expiredRank(b) ||
      new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0),
  );
}

/**
 * The quick filters, defined once.
 *
 * The URL stores an age band as its label ("18 – 25") because that is what the
 * chip shows, so the server needs the numeric bounds. Keeping the label, the
 * bounds and the accepted ad types here means the listing page and the filter
 * UI cannot disagree about what "26 – 30" means.
 */
export const QUICK_AD_TYPES = new Set(["premium", "golden", "free"]);

export const AGE_BANDS = {
  "18 – 25": { min: 18, max: 25 },
  "26 – 30": { min: 26, max: 30 },
  "31 – 35": { min: 31, max: 35 },
  "36 – 40": { min: 36, max: 40 },
  "40+": { min: 41, max: 99 },
};

export const AGE_BAND_LABELS = Object.keys(AGE_BANDS);
