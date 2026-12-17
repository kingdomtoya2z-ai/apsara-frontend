/**
 * Brand constants for apsara of india.
 *
 * Logo paths, generated brand assets and contact channels live here so the
 * identity stays in one place. Functional identifiers (storage keys, API config)
 * are unchanged.
 */

export const SITE_NAME = "apsara of india";
export const SITE_TAGLINE = "Premium Dating & Social Classifieds";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://apsaraofindia.com"
).replace(/\/$/, "");

/**
 * Brand assets.
 *
 * One entry per real consumer rather than one "logo" reused everywhere. The
 * browser tab, the iOS home screen and an Open Graph card want genuinely
 * different files, and serving one 2000px source to all three is how a 179 KB
 * download ends up painting a 16px icon.
 *
 * All are generated from the two supplied design files by
 * `scripts/build-brand-assets.py`, which crops the whitespace and emits each
 * size. Re-run it after replacing a source image.
 */
export const BRAND = {
  /**
   * Full circular lockup - "apsara of india". Header, footer, login and the
   * loading screen.
   *
   * Intrinsic size 512x512 (1:1), transparent outside the circle, so it must be
   * sized by HEIGHT and the intrinsic dimensions must match the file exactly.
   */
  logo: "/logo.png",

  /** Intrinsic size, matching the file exactly so next/image reserves the right box. */
  logoWidth: 512,
  logoHeight: 512,

  /**
   * Tab icons. Transparent, square, generated at each size the browser may ask
   * for. These are the ONLY files allowed in a general `<link rel="icon">` list -
   * see appleTouchIcon for why the opaque one must stay out of it.
   */
  favicon16: "/favicon-16.png",
  favicon32: "/favicon-32.png",
  favicon48: "/favicon-48.png",
  favicon96: "/favicon-96.png",
  favicon144: "/favicon-144.png",

  /**
   * Root fallback. Google's favicon crawler (Googlebot-Image) and any client
   * that ignores the declared <link rel="icon"> request this exact path.
   */
  faviconIco: "/favicon.ico",

  /**
   * iOS home screen ONLY. Never put this in a general icon list.
   *
   * It has to be opaque - iOS composites transparency onto black - so a browser
   * that picks it as an ordinary favicon paints exactly the white box this is
   * meant to avoid. It is reachable only through `rel="apple-touch-icon"`, which
   * iOS honours and desktop browsers ignore.
   *
   * Also square, because iOS applies its own rounded-rect mask and centre-crops
   * anything that is not.
   */
  appleTouchIcon: "/apple-touch-icon.png",

  heroFallback: "/og-image.png",
  avatarFallback: "/usericon.png",
  whatsappIcon: "/whatsapp.svg",

  /**
   * Open Graph / Twitter card. 1200x630 - the size Open Graph documents, and
   * the size lib/seo.js already declared, so the metadata is now true.
   */
  ogImage: "/og-image.png",
};

/** Support / contact channels. Phone lines are unchanged. */
export const CONTACT = {
  /** Used on /contact and the privacy policy. */
  infoEmail: "info@apsaraofindia.com",
  /** Used in the terms & conditions page. */
  contactEmail: "contact@apsaraofindia.com",
  /** Used in the Organization JSON-LD schema. */
  supportEmail: "support@apsaraofindia.com",
  /** Coin-package purchase WhatsApp line (918750710008). */
  salesWhatsapp: "918750710008",
  /** Public support WhatsApp line (919991210572). */
  supportWhatsapp: "919991210572",
  supportPhoneDisplay: "+91 99912 10572",
  supportPhoneTel: "+919991210572",
  country: "India",
  countryCode: "IN",
};

export const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/", icon: "instagram" },
  { label: "Facebook", href: "https://www.facebook.com/", icon: "facebook" },
  { label: "YouTube", href: "https://www.youtube.com/", icon: "youtube" },
];

/** Default meta copy. */
export const DEFAULT_SEO = {
  title: "apsara of india — Premium Dating & Social Classifieds",
  description:
    "apsara of india is India's premium dating and social classifieds. Browse refined profiles in your city, connect directly and post a free ad in minutes.",
  keywords:
    "apsara of india, premium classifieds india, dating classifieds india, social classifieds india, companionship india, free classified ads in india, post free ads in india",
  ogDescription:
    "India's premium dating & social classifieds. Refined profiles, real connections, direct contact.",
  twitterDescription:
    "India's premium dating & social classifieds. Refined profiles and real connections.",
};

/** Ad-type coin costs - mirrors the backend + React app. */
export const AD_TYPE_COSTS = { free: 0, golden: 100, premium: 200 };

export const AD_TYPES = [
  {
    value: "free",
    label: "Free",
    coins: 0,
    blurb: "Standard visibility",
  },
  {
    value: "golden",
    label: "Golden",
    coins: 100,
    blurb: "Featured visibility",
  },
  {
    value: "premium",
    label: "Premium",
    coins: 200,
    blurb: "Top placement priority",
  },
];

/** Coin packages, purchased over WhatsApp - same table as the React app. */
export const COIN_PACKAGES = [
  { name: "Starter", price: 500, coins: 700, bonus: "+40%" },
  { name: "Best Value", price: 1000, coins: 1500, bonus: "+50%", popular: true },
  { name: "Premium", price: 1500, coins: 2300, bonus: "+52%" },
  { name: "Platinum", price: 2000, coins: 3200, bonus: "+60%" },
];

export const SERVICES_LIST = [
  "Blowjob",
  "Handjob",
  "GFE",
  "Kissing",
  "Role Play",
  "Full Night",
  "Cum on Face",
  "Cum in Mouth",
  "69 Position",
  "Anal",
  "Threesome",
  "Incall",
  "Outcall",
];

export const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
];

/** Local storage keys - identical names to the React app for parity. */
export const STORAGE_KEYS = {
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  ageVerified: "ageVerified",
  /**
   * Cached user profile. Kept as the legacy key so existing sessions survive
   * the rebrand, because GET /api/v1/user/verify-token returns only
   * `{ success, message }` and cannot rehydrate a session on its own.
   */
  user: "hm_user",
};
