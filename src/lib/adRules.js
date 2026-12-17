/**
 * Per-ad-type rules, mirrored from backend/utils/adValidation.js.
 *
 * These are duplicated on purpose: the backend is authoritative and re-checks
 * every one of them, and the frontend cannot import from the backend repo. The
 * duplication is the problem, so it is kept to exactly one file per side and
 * both are commented as mirrors of each other. If you change a number here,
 * change `getMaxImagesForAdType` / `allowsContact` there in the same commit.
 */

/** Photos allowed, per ad type. Free carries none at all. */
export const MAX_IMAGES = {
  free: 0,
  golden: 2,
  premium: 4,
};

/** Lifetime after approval, for the copy shown next to the ad type. */
export const EXPIRY_LABEL = {
  free: "24 hours",
  golden: "4 days",
  premium: "1 week",
};

/**
 * Ad types that *collect* contact details: Golden and Premium. Free ads collect
 * none, so their fields are stripped on the way in rather than hidden on the
 * way out.
 */
export const CONTACT_TYPES = ["golden", "premium"];

/**
 * Ad types that show contact buttons *in a listing row*: Premium only.
 *
 * This is deliberately narrower than CONTACT_TYPES. A listing is a
 * comparison surface, so the buttons are reserved for the type that pays for
 * boosted placement; Golden carries a number for its own profile page but does
 * not advertise it across a page of results.
 */
export const LISTING_CONTACT_TYPES = ["premium"];

/** A user may hold one live free ad at a time. */
export const FREE_AD_LIMIT = 1;

/**
 * Expired ads are renewed onto a paid plan only. Free is deliberately absent:
 * renewal buys another visibility window, and a free ad has no window to buy.
 */
export const RENEWABLE_AD_TYPES = ["golden", "premium"];

export const isRenewableAdType = (adType) =>
  RENEWABLE_AD_TYPES.includes(normalizeAdType(adType));

/**
 * True for the dedicated `expired` status and for legacy records that still
 * carry `rejected`/`approved` with `isExpired: true`. Mirrors `isExpiredAd` in
 * backend/utils/adValidation.js; the backend migration rewrites the legacy
 * rows, but a cached page can still hold one.
 */
export const isExpiredAd = (ad) =>
  String(ad?.status || "").toLowerCase() === "expired" || ad?.isExpired === true;

export function normalizeAdType(adType) {
  const v = String(adType || "free").toLowerCase().trim();
  if (v === "golden") return "golden";
  if (v === "premium") return "premium";
  return "free";
}

export const maxImagesFor = (adType) =>
  MAX_IMAGES[normalizeAdType(adType)] ?? MAX_IMAGES.premium;

/** Whether an ad collects a phone number at all. */
export const allowsContact = (adType) =>
  CONTACT_TYPES.includes(normalizeAdType(adType));

/** Whether an ad's row shows call / WhatsApp buttons in a listing. */
export const showsListingContact = (adType) =>
  LISTING_CONTACT_TYPES.includes(normalizeAdType(adType));

export const expiryLabelFor = (adType) =>
  EXPIRY_LABEL[normalizeAdType(adType)] ?? EXPIRY_LABEL.premium;

/**
 * A listing-safe copy of an ad, for handing a product to a **client** component.
 *
 * A listing page has to send its whole ad list to the browser:
 * `RefinedAdGrid` is a client component because the quick filters re-sort and
 * filter in place, and Next serialises every prop it receives into the RSC
 * payload embedded in the HTML. Passing whole products there publishes each
 * advertiser's phone number in the page source whether or not a button renders
 * it.
 *
 * So the number is kept only for the type whose row actually shows a button —
 * Premium. Free and Golden are returned with the fields removed: Free must carry
 * no contact at all, and Golden's number belongs to its own profile page, not to
 * every results page it appears on.
 *
 * The optional Telegram handle follows the same rule as the phone numbers: it
 * is stripped from any row that does not render a Telegram button.
 *
 * Hiding a field is not the same as not sending it. Callers that legitimately
 * need the number — the owner's dashboard, the edit form — keep the original.
 */
export function forListing(product) {
  if (!product) return product;

  /*
   * An expired ad keeps its place in the listing but loses its media and
   * contact details until it is renewed. The backend already strips these, so
   * this is the second half of the same rule: a stale cached response, or a
   * caller that fetched the owner's copy, still cannot publish them.
   */
  if (isExpiredAd(product)) {
    return {
      ...product,
      productImg: [],
      contact: undefined,
      whatsapp: undefined,
      telegram: undefined,
    };
  }

  if (showsListingContact(product.adType)) return product;
  const { contact, whatsapp, telegram, ...rest } = product;
  void contact;
  void whatsapp;
  void telegram;
  return rest;
}

/** Map `forListing` over a list. */
export const forListingAll = (products) => (products || []).map(forListing);

/** One line describing what an ad type includes, for the form and the badges. */
export function adTypeSummary(adType) {
  switch (normalizeAdType(adType)) {
    case "free":
      return "No photos, no contact details. Lasts 24 hours after approval.";
    case "golden":
      return "Up to 2 photos with your contact details. Lasts 4 days after approval.";
    default:
      return "Up to 4 photos with your contact details. Lasts 1 week after approval.";
  }
}