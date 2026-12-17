import { NextResponse } from "next/server";

/**
 * Edge rules, in the order a request meets them:
 *
 *   1. Legacy blog / old-category URL -> 301 to the equivalent live page
 *   2. Crawler hitting an ad profile or an area page -> 302 to that page's
 *      parent city page
 *   3. Apex host (bare domain)       -> 301 to the canonical host
 *
 * Both live in middleware rather than `.htaccess` because the live app is a
 * Next.js server on Railway behind Railway's own edge proxy - there is no
 * Apache in front of it to carry a rewrite rule.
 */

/* ------------------------------------------------------------------ *
 * 1. Canonical host
 * ------------------------------------------------------------------ */

/**
 * Single source of truth with src/lib/site.js. Resolved here so the redirect
 * can never drift away from the origin the sitemaps and canonicals advertise.
 */
const CANONICAL_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://apsaraofindia.com"
).replace(/\/$/, "");

const CANONICAL_HOST = new URL(CANONICAL_ORIGIN).host.toLowerCase();

/** The apex is just the canonical host with the `www.` label removed. */
const APEX_HOST = CANONICAL_HOST.replace(/^www\./, "");

/**
 * Railway terminates TLS at its edge and forwards the original hostname, so
 * `x-forwarded-host` is authoritative when present and `host` is the
 * fallback. Either may carry a port and/or a comma-separated proxy chain.
 */
function readHost(request) {
  const raw = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!raw) return "";
  return raw.split(",")[0].trim().toLowerCase().split(":")[0];
}

/* ------------------------------------------------------------------ *
 * 2. Legacy URLs from the old WordPress site
 * ------------------------------------------------------------------ */

/**
 * Paths with no equivalent on the classifieds app. The old blog, archives,
 * author pages and WordPress internals still sit in Google's index and 404 on
 * every crawl; the homepage is the useful destination for all of them.
 */
const LEGACY_HOME_PATHS = new Set([
  "/$",
  "/):attr_identifier==",
  "/2024",
  "/author",
  "/category",
  "/male-escorts",
  "/services",
  "/wp-content",
]);

/** Same idea, for whole path families (with or without a trailing slash). */
const LEGACY_HOME_PREFIX =
  /^\/(?:tag|author|wp-content|wp-includes|2024|blog)(?:\/|$)/;

/**
 * Resolve a legacy URL to the live page that replaced it.
 *
 * `escort` was the old category slug. Old ad links also carried an extra city
 * segment and a trailing `/details/<id>`; dropping the id lands the visitor on
 * the listing the ad used to belong to, which is what the SEO audit asks for.
 *
 * Returns null for a current, valid route so the rules below can still see it.
 */
function legacyRedirectPath(pathname) {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // A malformed escape is still just a legacy string; match it as received.
  }

  const path = decoded.replace(/\/+$/, "") || "/";

  if (LEGACY_HOME_PREFIX.test(path) || LEGACY_HOME_PATHS.has(path)) return "/";
  if (path === "/category/call-girls" || path === "/call") return "/call-girls";

  if (path === "/escort") return "/call-girls";
  if (!path.startsWith("/escort/")) return null;

  const parts = path
    .slice("/escort/".length)
    .replace(/\/details\/[^/]+$/, "")
    .split("/")
    .filter(Boolean);

  // /escort/delhi/delhi/details/<id> -> /call-girls/delhi, not /delhi/delhi.
  if (parts.length > 1 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
    parts.splice(1, 1);
  }

  return parts.length ? `/call-girls/${parts.join("/")}` : "/call-girls";
}

/**
 * Single-hop permanent redirect to the canonical host. Legacy links arrive on
 * both apex and www, so the host is set here instead of leaving them to bounce
 * through a second redirect. When the canonical origin is itself the apex
 * (apsara of india), the guard in middleware() leaves it untouched.
 */
function permanentRedirectTo(request, pathname, search) {
  const target = request.nextUrl.clone();
  target.protocol = "https:";
  target.host = CANONICAL_HOST;
  target.port = "";
  target.pathname = pathname;
  target.search = search;

  const response = NextResponse.redirect(target, 301);
  response.headers.set("Vary", "x-forwarded-host, host");
  response.headers.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  return response;
}

/* ------------------------------------------------------------------ *
 * 3. Ad profiles are not index targets
 * ------------------------------------------------------------------ */

/**
 * The only first path segments that are public categories.
 *
 * Both patterns below are anchored on this rather than matching any three
 * segments, because several app routes have exactly that shape - a crawler
 * hitting /dashboard/ads/locations must not be redirected as if it were a
 * locality page. Mirrors the `slug` values in src/lib/categories.js.
 */
const CATEGORY_SLUGS = new Set(["call-girls", "massage", "couple-friendly"]);

/**
 * An ad profile URL, in either shape the app routes:
 *
 *   /call-girls/tezpur/details/<slug>
 *   /call-girls/tezpur/bawana/details/<slug>
 *
 * The location segment is optional, so it cannot simply be counted. Captured
 * groups: 1 = category, 2 = city, 3 = optional area, 4 = ad slug or id.
 */
const AD_DETAIL_PATH =
  /^\/([^/]+)\/([^/]+)\/(?:([^/]+)\/)?details\/([^/]+)\/?$/;

/**
 * An area / locality page: /call-girls/tezpur/bawana. Exactly three segments,
 * which is why it needs the CATEGORY_SLUGS guard above.
 */
const AREA_PATH = /^\/([^/]+)\/([^/]+)\/([^/]+)\/?$/;

/**
 * The parent city page for a URL that must not be indexed.
 *
 * Both ad profiles and area pages resolve to their city: `/{category}/{city}`.
 *
 * City pages are deliberately NOT matched - they are index targets. Category
 * pages are one segment and cannot match either pattern.
 *
 * The city and not the area is the target in both cases: the city page is the
 * one with the whole inventory behind it, so it is the page worth ranking. For
 * an ad that is the city the ad is listed under; for an area page it is that
 * area's own city.
 */
function parentCityPath(pathname) {
  const ad = AD_DETAIL_PATH.exec(pathname);
  if (ad) {
    if (!CATEGORY_SLUGS.has(ad[1].toLowerCase())) return null;
    return `/${ad[1]}/${ad[2]}`;
  }

  const area = AREA_PATH.exec(pathname);
  if (area && CATEGORY_SLUGS.has(area[1].toLowerCase())) {
    return `/${area[1]}/${area[2]}`;
  }

  return null;
}

/**
 * Anything automated. Broad on purpose — an unrecognised crawler reaching an ad
 * page costs nothing, whereas a search engine that slips past costs the whole
 * point of the change.
 */
const CRAWLER_MARKER = /(bot\b|crawler|spider|slurp|archiver|scrap|curl\/|wget\/|python-requests|okhttp|java\/|axios|headlesschrome)/i;

/**
 * Link-preview fetchers, which are NOT search engines.
 *
 * These request a URL only to build a card for a chat or social post, and they
 * follow what they are given. Redirecting them sends the card to the city page
 * instead of the ad - so a WhatsApp or Twitter share of an ad would show a list
 * of other ads. On a site whose whole model is sharing links, that is a real
 * regression, and it buys nothing: none of these decide what goes in an index.
 *
 * LinkedIn is here for the same reason despite looking like a network: it fetches
 * for a preview, it has no web index of its own.
 */
const LINK_PREVIEW_FETCHER =
  /(twitterbot|facebookexternalhit|facebookcatalog|linkedinbot|slackbot|whatsapp|telegrambot|discordbot|pinterest|redditbot|skypeuripreview|embedly|quora|tumblr|vkshare|bitlybot|nuzzel|outbrain|flipboard|iframely|vkshare)/i;

/** True only for a crawler we actually want consolidated. */
function isSearchCrawler(userAgent) {
  const ua = userAgent || "";
  if (!ua) return false;
  if (LINK_PREVIEW_FETCHER.test(ua)) return false;
  return CRAWLER_MARKER.test(ua);
}

export function middleware(request) {
  const { pathname, search } = request.nextUrl;

  /* ---- 1. Legacy URLs -> live pages ---- */

  const legacyPath = legacyRedirectPath(pathname);
  if (legacyPath) return permanentRedirectTo(request, legacyPath, search);

  /* ---- 2. Ad profile + crawler -> parent city page ---- */

  const cityPath = parentCityPath(pathname);

  if (cityPath && isSearchCrawler(request.headers.get("user-agent"))) {
    /**
     * Built in one hop: the canonical host and the city path together, so a
     * crawler arriving on the apex does not have to follow a redirect to www
     * only to be redirected again.
     */
    const target = request.nextUrl.clone();
    target.protocol = "https:";
    target.host = CANONICAL_HOST;
    target.port = "";
    target.pathname = cityPath;
    target.search = search;

    /**
     * 302, deliberately, not 301.
     *
     * This only ever reaches crawlers, so permanence buys nothing, and a 301 is
     * cached by Google for a year. This is crawl-budget policy, not a permanent
     * URL move, and a policy the site may reverse next quarter should not be
     * cemented in a cache it cannot recall. Swap to 301 if the intent is
     * permanent and the signal transfer is wanted.
     *
     * The ad pages also send `noindex` and a canonical pointing at the same city
     * page, so a crawler that ignores this redirect still leaves them out of the
     * index.
     */
    const response = NextResponse.redirect(target, 302);

    /**
     * `Vary: User-Agent` is load-bearing. The response body differs by user
     * agent - crawlers get the city page, humans get the ad - so a shared cache
     * entry without this would hand one of them the other's response and either
     * de-index the ads for real visitors or show them a city page.
     *
     * Not cached beyond revalidation: the variant count across user agents is
     * unbounded, and crawler traffic is far too low for caching to matter.
     */
    response.headers.set("Vary", "User-Agent");
    response.headers.set("Cache-Control", "private, max-age=0, must-revalidate");

    return response;
  }

  /* ---- 3. Apex host -> canonical www host ---- */

  const host = readHost(request);

  /**
   * Only the apex redirects. www, the default `*.up.railway.app` domain and
   * localhost are all left alone, so deploying this cannot lock out the
   * service or bounce developers between environments.
   */
  if (!host || host !== APEX_HOST || host === CANONICAL_HOST) {
    return NextResponse.next();
  }

  return permanentRedirectTo(request, pathname, search);
}

export const config = {
  /**
   * Every path, including assets and robots.txt. The apex is a redirect-only
   * host and must not serve any content of its own, or it becomes a duplicate
   * of the whole site rather than of just the homepage.
   */
  matcher: ["/:path*"],
};