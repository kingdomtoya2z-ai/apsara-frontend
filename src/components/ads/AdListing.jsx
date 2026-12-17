import Link from "next/link";
import { Suspense } from "react";
import { MapPin, ChevronRight, CheckCircle2 } from "lucide-react";
import {
  getStates,
  getStateForCity,
  getTopCitiesByState,
  searchProducts,
  getSeoRecord,
  getBanner,
} from "@/lib/api";
import { getCategory } from "@/lib/categories";
import { slugify, titleCaseFromSlug, withSlugs } from "@/lib/slug";
import { formatNumber } from "@/lib/utils";
import { QUICK_AD_TYPES, AGE_BANDS } from "@/lib/adSort";
import { forListingAll } from "@/lib/adRules";
import {
  breadcrumbSchema,
  collectionPageSchema,
  localBusinessSchema,
  JsonLd,
} from "@/lib/seo";
import { SponsorBanner } from "@/components/ads/SponsorBanner";
import { AdGridSkeleton } from "@/components/ui/Skeleton";
import { Pagination } from "@/components/ui/Pagination";
import { Badge } from "@/components/ui/Badge";
import {
  FilterPanel,
  FilterSheet,
  QuickFilters,
  RefinedAdGrid,
} from "@/components/search/Filters";
import { CitySearchTrigger } from "@/components/search/CitySearchTrigger";

export const revalidate = 120;
const PER_PAGE = 12;

/**
 * Listing page for every category / city / location combination.
 *
 * Server-rendered end to end: filters live in the URL, the product query runs on
 * the server, and the whole result set is in the initial HTML.
 */
export async function AdListingPage({
  categorySlug,
  citySlug,
  locationSlug,
  searchParams = {},
}) {
  const category = getCategory(categorySlug);

  // Unknown category: let the catch-all 404 handle it, never a soft 200.
  if (!category) return null;

  const cityName = citySlug ? titleCaseFromSlug(citySlug) : "";
  const locationName = locationSlug ? titleCaseFromSlug(locationSlug) : "";

  // Reverse-resolve the real display names the backend stored.
  const stateName = cityName ? await getStateForCity(cityName) : "";
  const { states } = await getStates();

  /**
   * The whole taxonomy is handed to the filter UI so state -> city -> area can
   * cascade in the browser. Passing only the currently-selected state's cities
   * meant picking a new state left the City dropdown listing the old state's
   * cities until the page re-rendered, which is what made the filters feel
   * broken. `getStates()` is already cached server-side, so this costs nothing.
   */
  const taxonomy = states.map((s) => ({
    name: s.name,
    cities: (s.cities || []).map((c) => ({
      name: c.name,
      locations: (c.locations || [])
        .map((l) => (typeof l === "string" ? l : l?.name))
        .filter(Boolean),
    })),
  }));

  const page = Math.max(Number(searchParams.page) || 1, 1);

  /*
   * The home/header search resolves to a listing URL and adds `?from=search`.
   * That marker is what enables the admin-only Edit action on each row - a
   * normal browse of the same city page stays untouched.
   */
  const fromSearch = String(searchParams.from || "") === "search";

  /*
   * The quick filters live in the query string and are executed by the backend.
   *
   * They used to be applied in the browser to the twelve results already on
   * screen. Because the endpoint sorts premium-first, page one is almost
   * entirely premium, so choosing "Free" or "Golden" produced an empty page
   * even though the site has plenty of both - the filters looked broken. Sending
   * them to the server means each one narrows the whole result set, and the
   * total shown next to the filter is the real total.
   */
  const adType = QUICK_AD_TYPES.has(searchParams.adType) ? searchParams.adType : "";
  const ageBand = AGE_BANDS[searchParams.age] || null;
  const hasPhotos = searchParams.withPhotos === "1" ? "1" : "";
  const keyword = String(searchParams.q || "").trim().slice(0, 80);

  const [seo, products, banner, relatedTopCities] = await Promise.all([
    getSeoRecord({
      category: category.slug,
      state: stateName,
      city: cityName,
      location: locationName,
    }).catch(() => null),
    searchProducts({
      category: category.slug,
      city: citySlug || "",
      location: locationSlug || "",
      // A state is only sent when no city narrows it further - a city implies
      // its state, and sending both would over-constrain the match.
      state: citySlug ? "" : stateName || "",
      adType,
      ageMin: ageBand ? ageBand.min : "",
      ageMax: ageBand ? ageBand.max : "",
      hasPhotos,
      search: keyword,
      page,
      limit: PER_PAGE,
    }).catch(() => ({ products: [], total: 0, exactMatch: true })),
    getBanner({
      category: category.slug,
      state: stateName,
      city: cityName,
      location: locationName,
    }).catch(() => null),
    stateName
      ? getTopCitiesByState(stateName).catch(() => [])
      : Promise.resolve([]),
  ]);

  const list = products.products.map(withSlugs).filter(Boolean);
  const totalPages = Math.max(Math.ceil((products.total || 0) / PER_PAGE), 1);

  /* ---------------- Headings & copy ---------------- */

  const h1 = locationName
    ? `${category.name} in ${locationName}, ${cityName}`
    : cityName
      ? `${category.name} in ${cityName}`
      : `${category.name} in India`;

  const breadcrumb = [
    { name: "Home", url: "/" },
    { name: category.name, url: `/${category.slug}` },
    ...(cityName
      ? [
          {
            name: cityName,
            url: `/${category.slug}/${citySlug}`,
          },
        ]
      : []),
    ...(locationName
      ? [
          {
            name: locationName,
            url: `/${category.slug}/${citySlug}/${locationSlug}`,
          },
        ]
      : []),
  ];

  const seoDescription =
    seo?.description ||
    (cityName
      ? `Browse ${category.name.toLowerCase()} in ${cityName}. Real profiles with photos, direct WhatsApp, Telegram and call contact. Post your own ad free on apsara of india.`
      : `Find ${category.name.toLowerCase()} across all major Indian cities on apsara of india. Post free classified ads and connect directly.`);

  const otherCities = relatedTopCities
    .filter((c) => String(c.name).toLowerCase() !== cityName.toLowerCase())
    .slice(0, 12);

  const buildHref = (p) => {
    const base = `/${category.slug}${citySlug ? `/${citySlug}` : ""}${
      locationSlug ? `/${locationSlug}` : ""
    }`;
    const params = new URLSearchParams();
    if (p > 1) params.set("page", String(p));
    if (fromSearch) params.set("from", "search");
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  };

  return (
    <>
      {/* Structured data */}
      <JsonLd
        data={[
          breadcrumbSchema(breadcrumb),
          collectionPageSchema({
            name: h1,
            description: seoDescription,
            url: buildHref(page).split("?")[0],
            numberOfItems: products.total || 0,
          }),
          cityName
            ? localBusinessSchema({
                name: `${category.name} in ${cityName}`,
                city: cityName,
                state: stateName,
                category: category.name,
              })
            : null,
        ].filter(Boolean)}
      />

      {/* Admin-configured <head> tags */}
      {seo?.linkTag ? <AdminLinkTags linkTag={seo.linkTag} /> : null}

      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="border-b border-hairline bg-white"
      >
        <div className="container-page">
          <ol className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-3 text-[12.5px] text-ink-500">
            {breadcrumb.map((item, i) => {
              const last = i === breadcrumb.length - 1;
              return (
                <li key={item.name} className="flex shrink-0 items-center gap-1.5">
                  {i > 0 ? (
                    <ChevronRight
                      className="size-3.5 text-ink-300"
                      aria-hidden="true"
                    />
                  ) : null}
                  {last ? (
                    <span
                      className="font-semibold text-ink-900"
                      aria-current="page"
                    >
                      {item.name}
                    </span>
                  ) : (
                    <Link
                      href={item.url}
                      className="whitespace-nowrap hover:text-brand-700"
                    >
                      {item.name}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </nav>

      {/* Search trigger */}
      <div className="container-page pt-5">
        <CitySearchTrigger
          states={states}
          currentCategory={category.slug}
          currentState={stateName}
          currentCity={cityName}
        />
      </div>

      {/* Title block */}
      <div className="container-page pt-5 sm:pt-6">
        <header className="relative overflow-hidden rounded-[20px] border border-hairline bg-surface px-5 py-6 shadow-[var(--shadow-card)] sm:px-7 sm:py-7">
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-brand-50/80 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full border border-brand-200/60"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-5 -top-8 size-36 rounded-full border border-brand-200/40"
            aria-hidden="true"
          />
          <div className="relative">
            <p className="flex items-center gap-2.5 text-[10.5px] font-bold uppercase tracking-[0.22em] text-brand-700">
              <span className="h-px w-7 bg-brand-500" aria-hidden="true" />
              Curated Directory
            </p>
            <h1 className="mt-2.5 text-[26px] font-bold leading-tight text-ink-900 sm:text-[33px]">
              {h1}
            </h1>
            <p className="mt-2.5 max-w-3xl text-[14px] leading-relaxed text-ink-500 sm:text-[14.5px]">
              {seoDescription}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {cityName ? (
                <Badge tone="neutral" size="md">
                  <MapPin className="size-3" aria-hidden="true" />
                  {locationName ? `${locationName}, ${cityName}` : cityName}
                </Badge>
              ) : null}
              {stateName ? (
                <Badge tone="neutral" size="md">
                  {stateName}
                </Badge>
              ) : null}
              <Badge tone="brand" size="md">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                {formatNumber(products.total || 0)} active profiles
              </Badge>
            </div>
          </div>
        </header>
      </div>

      {/* Body.
          mobile  : 1 col  (sponsor banner on top, filter sheet button, results)
          lg      : 2 col  (results + sponsor banner rail)
          xl      : 3 col  (filter sidebar + results + sponsor banner rail)

          The city-wise sponsor banner sits at the top on mobile/tablet and in
          the right-hand rail from `lg` up. The results section stays inside the page container with
          balanced padding and the grid shows two ads per row through laptop
          width with generous spacing between the cards. */}
      <div className="container-page py-7">
        <div
          className={`grid gap-6 ${
            banner?.imageUrl
              ? "lg:grid-cols-[minmax(0,1fr)_288px] xl:grid-cols-[248px_minmax(0,1fr)_288px]"
              : "xl:grid-cols-[248px_minmax(0,1fr)]"
          }`}
        >
          <FilterPanel
            taxonomy={taxonomy}
            currentCategory={category.slug}
            value={{
              state: stateName,
              city: cityName,
              location: locationName,
              category: category.slug,
            }}
            resultCount={products.total || 0}
          />

          <div className="min-w-0">
            {/* Admin banner: above the results on phones and tablets, where
                there is no right rail. Hidden from `lg` up, where the rail
                variant below takes over. */}
            <SponsorBanner banner={banner} variant="top" />
            {/* Mounted from `md` up only, matching the trigger. Rendering the
                sheet below that would leave a dialog wired up with no way to
                open it. */}
            <div className="hidden md:block xl:hidden">
              <FilterSheet
                taxonomy={taxonomy}
                currentCategory={category.slug}
            value={{
                  state: stateName,
                  city: cityName,
                  location: locationName,
                  category: category.slug,
                }}
                resultCount={products.total || 0}
              />
            </div>

            <div className="mt-4 xl:mt-0">
              <Suspense fallback={<AdGridSkeleton count={8} />}>
                <Results
                  products={list}
                  total={products.total || 0}
                  currentPage={page}
                  totalPages={totalPages}
                  basePath={buildHref(page).split("?")[0]}
                  emptyLabel={locationName || cityName}
                  adminEdit={fromSearch}
                  fromSearch={fromSearch}
                />
              </Suspense>
            </div>
          </div>

          {/* Sponsor banner rail: right side only, from `lg` up. */}
          <SponsorBanner banner={banner} variant="rail" />
        </div>

        {/* Admin-configured SEO body copy */}
        {seo?.htmlSnippet ? (
          <div
            className="seo-snippet surface mt-10 p-6"
            dangerouslySetInnerHTML={{ __html: seo.htmlSnippet }}
          />
        ) : null}
      </div>

      {/* Sibling cities for internal linking */}
      {otherCities.length ? (
        <section className="border-t border-hairline bg-white py-9">
          <div className="container-page">
            <h2 className="text-[17px] font-bold text-ink-900">
              Other top cities in {stateName}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {otherCities.map((c) => (
                <li key={c._id || c.name}>
                  <Link
                    href={`/${category.slug}/${slugify(c.name)}`}
                    className="inline-flex h-9 items-center rounded-full border border-hairline px-4 text-[13px] font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Results grid + client-side refinement + pagination. */
function Results({
  products,
  total,
  currentPage,
  totalPages,
  basePath,
  emptyLabel,
  adminEdit = false,
  fromSearch = false,
}) {
  return (
    <>
      <QuickFilters total={total} />

      <div className="mt-5">
        {/* RefinedAdGrid, not AdGrid: the quick filters only have an effect if
            the grid itself is filtered. It reads the same URL params the chips
            write, so the two cannot disagree.

            Contact is kept only for Premium, which is the one type whose row
            shows a call/WhatsApp button. Free and Golden are stripped: anything
            passed to a client component is serialised into the page's RSC
            payload, so a number that no button renders would still be readable
            in the listing HTML. */}
        <RefinedAdGrid
          products={forListingAll(products)}
          total={total}
          emptyLabel={emptyLabel}
          adminEdit={adminEdit}
        />
      </div>

      <Pagination
        className="mt-9"
        current={currentPage}
        total={totalPages}
        buildHref={(p) => {
          // Keep the search marker so page 2 of a search still offers the
          // admin Edit action instead of silently dropping it.
          const params = new URLSearchParams();
          if (p > 1) params.set("page", String(p));
          if (fromSearch) params.set("from", "search");
          const qs = params.toString();
          return qs ? `${basePath}?${qs}` : basePath;
        }}
      />
    </>
  );
}

/**
 * Renders the admin's raw <link>/<meta> string from the /api/v1/seo record.
 * React 19 hoists these into <head> automatically, so crawlers get them in the
 * initial HTML instead of after a client-side effect.
 * <script> tags and admin-supplied canonicals are stripped for safety.
 */
function AdminLinkTags({ linkTag }) {
  const nodes = parseHeadTags(linkTag);
  if (!nodes.length) return null;
  return (
    <>
      {nodes.map((n, i) =>
        n.tag === "meta" ? (
          <meta key={i} {...n.attrs} />
        ) : (
          <link key={i} {...n.attrs} />
        ),
      )}
    </>
  );
}

/**
 * React DOM prop names whose spelling differs from the HTML attribute.
 * The admin's /api/v1/seo `linkTag` is raw HTML, so `<link hreflang=...>` arrives
 * as `hreflang` and React logs "Invalid DOM property `hreflang`. Did you mean
 * `hrefLang`?". Normalising here keeps the console clean without touching the
 * stored record.
 */
const REACT_PROP_ALIASES = {
  hreflang: "hrefLang",
  crossorigin: "crossOrigin",
  referrerpolicy: "referrerPolicy",
  nomodule: "noModule",
  acceptcharset: "acceptCharset",
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  maxlength: "maxLength",
  contenteditable: "contentEditable",
  srcset: "srcSet",
  imagesrcset: "imageSrcSet",
  imagesizes: "imageSizes",
  usemap: "useMap",
  ismap: "isMap",
};

/** Parse a head-tag snippet into {tag, attrs} records with valid prop names. */
function parseHeadTags(linkTag) {
  const cleaned = String(linkTag || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<link[^>]*rel\s*=\s*["']?canonical["']?[^>]*>/gi, "")
    .trim();
  if (!cleaned) return [];

  return cleaned
    .split(/(?=<(?:meta|link)\b)/i)
    .map((chunk) => {
      const tag = /^\s*<(meta|link)\b/i.test(chunk)
        ? chunk.match(/^\s*<(meta|link)/i)[1].toLowerCase()
        : null;
      if (!tag) return null;

      const attrs = {};
      const re = /([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
      let m;
      while ((m = re.exec(chunk))) {
        const key =
          REACT_PROP_ALIASES[m[1]] || REACT_PROP_ALIASES[m[1].toLowerCase()] || m[1];
        attrs[key] = m[3] ?? m[4] ?? m[5];
      }
      if (tag === "link" && !attrs.rel) return null;
      if (tag === "meta" && !attrs.name && !attrs.property) return null;
      return { tag, attrs };
    })
    .filter(Boolean);
}
