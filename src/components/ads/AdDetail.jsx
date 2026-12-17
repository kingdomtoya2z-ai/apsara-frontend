import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import {
  MapPin,
  CalendarRange,
  UserRound,
  Tag,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  getProductById,
  getRelatedProducts,
  getStateForCity,
} from "@/lib/api";
import { getCategory } from "@/lib/categories";
import { allowsContact, isExpiredAd, normalizeAdType } from "@/lib/adRules";
import {
  imageUrls,
  parseServices,
  slugify,
  titleCaseFromSlug,
  withSlugs,
} from "@/lib/slug";
import {
  buildMetadata,
  breadcrumbSchema,
  serviceSchema,
  JsonLd,
} from "@/lib/seo";
import { AdGallery } from "@/components/ads/AdGallery";
import { StickyContactBar } from "@/components/contact/StickyContactBar";
import { ContactActions } from "@/components/contact/ContactActions";
import { AdCardHorizontal } from "@/components/ads/AdCard";
import { Badge, AdTypeBadge } from "@/components/ui/Badge";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const revalidate = 300;
const RELATED = 8;

/**
 * Ad detail page.
 *
 * Server-rendered from the product id alone. The React app read the product
 * from `location.state`, so a direct visit or a crawler hit rendered the listing
 * page instead of the profile — this always renders the real profile.
 *
 * Reading order: visual → identity → trust → information → action.
 */
export async function AdDetailPage({ params }) {
  const { categorySlug, citySlug, locationSlug, productId } = await params;

  const raw = await getProductById(productId);
  if (!raw) {
    /**
     * Removed and expired ads were most of the 404s in the SEO audit. Keep the
     * link value by sending the visitor to the listing the ad belonged to
     * instead of a 404. 308 is permanent so search engines replace the URL.
     */
    permanentRedirect(
      `/${categorySlug}/${citySlug}${locationSlug ? `/${locationSlug}` : ""}`,
    );
  }

  const product = withSlugs(raw);
  const canonicalSlug = product.slug;

  /*
   * Old links used the database id. Send them to the readable title slug with
   * a permanent redirect so the value moves to the canonical URL. The backend
   * accepts both forms, so this only fires after a successful lookup.
   */
  if (canonicalSlug && productId !== canonicalSlug) {
    permanentRedirect(
      `/${product.categorySlug}/${product.citySlug}${
        product.locationSlug ? `/${product.locationSlug}` : ""
      }/details/${canonicalSlug}`,
    );
  }

  const category = getCategory(product.categorySlug || categorySlug);
  const stateName = await getStateForCity(product.city);

  const related = (await getRelatedProducts(raw, { limit: RELATED }))
    .map(withSlugs)
    .filter(Boolean);

  const isFree = normalizeAdType(product.adType) === "free";
  const expired = isExpiredAd(product);

  // Expired ads keep their public page but show no photos until renewed.
  const images = isFree || expired ? [] : imageUrls(product);
  const services = parseServices(product.services);
  // Golden and Premium ads carry contact details and show the buttons on this
  // page. Free ads collect none and render no action anywhere, and an expired
  // ad has nothing to contact until it is renewed. ContactActions enforces this
  // itself; this is for the surrounding copy, which must not promise a button
  // that will not be there.
  const showsContact = !expired && allowsContact(product.adType);
  const href = `/${product.categorySlug}/${product.citySlug}${
    product.locationSlug ? `/${product.locationSlug}` : ""
  }/details/${product.slug || product._id}`;

  const breadcrumb = [
    { name: "Home", url: "/" },
    { name: category?.name || product.category, url: `/${product.categorySlug}` },
    {
      name: product.city,
      url: `/${product.categorySlug}/${slugify(product.city)}`,
    },
    ...(product.location
      ? [
          {
            name: product.location,
            url: `/${product.categorySlug}/${slugify(product.city)}/${slugify(
              product.location,
            )}`,
          },
        ]
      : []),
    { name: product.title },
  ];

  const factLocation =
    [product.location, product.city, product.state].filter(Boolean).join(", ") ||
    "—";

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(breadcrumb),
          serviceSchema({
            product,
            url: href,
            categoryName: category?.name,
            city: product.city,
            state: stateName,
          }),
        ].filter(Boolean)}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="border-b border-hairline bg-[#fdfbf7]">
        <div className="container-page">
          <ol className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-3 text-[12.5px] text-ink-500">
            {breadcrumb.map((item, i) => {
              const last = i === breadcrumb.length - 1;
              return (
                <li key={item.name} className="flex shrink-0 items-center gap-1.5">
                  {i > 0 ? (
                    <ChevronRight className="size-3.5 text-ink-300" aria-hidden="true" />
                  ) : null}
                  {last || !item.url ? (
                    <span
                      className="max-w-[46vw] truncate font-semibold text-ink-900"
                      aria-current="page"
                    >
                      {item.name}
                    </span>
                  ) : (
                    <Link href={item.url} className="whitespace-nowrap hover:text-brand-700">
                      {item.name}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </nav>

      <div className="container-page py-5 sm:py-8 lg:py-10">
        {expired ? (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-[16px] border border-amber-200 bg-warning-soft px-4 py-3.5 text-[13.5px] leading-relaxed text-amber-800"
          >
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              <strong className="font-bold">This advertisement has expired.</strong>{" "}
              Its photos and contact details are hidden while it is inactive.
              The advertiser can renew it as Golden or Premium to make it live
              again.
            </p>
          </div>
        ) : null}

        {/* ---- Profile card ----
            New editorial structure: a single dark identity header, then a
            two-column body (gallery left, details + contact right) on desktop.
            On phones the title comes first, followed by the gallery and the
            details in a single readable column. All data and rules are the
            same as before; only the presentation changes. */}
        <article className="overflow-hidden rounded-[24px] border border-hairline bg-surface shadow-[var(--shadow-card)]">
          <header className="relative overflow-hidden bg-ink-900 px-5 py-7 text-white sm:px-8 sm:py-9 lg:px-10">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute -right-24 -top-28 size-80 rounded-full border border-brand-500/25" />
              <div className="absolute -right-10 -top-12 size-52 rounded-full border border-brand-500/15" />
              <div className="absolute -bottom-24 left-1/3 size-72 rounded-full bg-brand-500/10 blur-3xl" />
              <div className="absolute right-12 top-1/2 hidden h-32 w-px -translate-y-1/2 bg-gradient-to-b from-transparent via-brand-500/40 to-transparent lg:block" />
            </div>

            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
              <div className="min-w-0">
                <p className="flex items-center gap-2.5 text-[10.5px] font-bold uppercase tracking-[0.22em] text-brand-300">
                  <span className="h-px w-7 bg-brand-500" aria-hidden="true" />
                  {category?.name || product.category || "Profile"}
                </p>
                <h1 className="mt-3 max-w-3xl font-display text-[28px] font-bold leading-[1.1] text-white sm:text-[36px] lg:text-[42px]">
                  {product.title}
                </h1>
                <p className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-ink-300">
                  <MapPin className="size-4 shrink-0 text-brand-400" aria-hidden="true" />
                  <span>
                    <Link
                      href={`/${product.categorySlug}/${slugify(product.city)}`}
                      className="font-semibold text-white/90 underline decoration-brand-500/50 underline-offset-4 transition-colors hover:text-brand-200"
                    >
                      {product.city}
                    </Link>
                    {product.state ? `, ${product.state}` : ""}
                    {product.location ? ` · ${product.location}` : ""}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:max-w-[280px] lg:justify-end">
                {expired ? (
                  <Badge
                    tone="neutral"
                    size="md"
                    className="border-white/15 bg-white/10 text-white"
                  >
                    <span aria-hidden="true">●</span> Expired
                  </Badge>
                ) : (
                  <Badge tone="success" size="md">
                    <span aria-hidden="true">●</span> Active
                  </Badge>
                )}
                {product.adType && product.adType !== "free" ? (
                  <AdTypeBadge adType={product.adType} size="md" />
                ) : null}
                {product.age ? (
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/90">
                    {product.age} yrs
                  </span>
                ) : null}
              </div>
            </div>
            <div
              className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-500/70 to-transparent"
              aria-hidden="true"
            />
          </header>

          <div
            className={cn(
              "grid",
              images.length > 0 &&
                "lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]",
            )}
          >
            {/* ---- Gallery ----
                Free ads carry no photo, so the gallery is omitted rather than
                rendered as an empty frame. Older free ads posted before the
                no-photo rule still have one stored, which is why this is
                decided on the ad type and not on `images.length`. */}
            {images.length ? (
              <section
                aria-label="Photos"
                className="min-w-0 border-b border-hairline bg-[#f2ede3] p-3.5 sm:p-5 lg:border-b-0 lg:border-r lg:p-6"
              >
                <AdGallery images={images} title={product.title} />
              </section>
            ) : null}

            <div
              className={cn(
                "flex min-w-0 flex-col",
                !images.length && "mx-auto w-full max-w-3xl",
              )}
            >
              {/* Description + quick facts */}
              <section className="p-5 sm:p-7 lg:p-8">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-700">
                  Profile
                </p>
                {product.about ? (
                  <>
                    <h2
                      id="about-h"
                      className="mt-1.5 text-[22px] font-bold text-ink-900 sm:text-[25px]"
                    >
                      About Me
                    </h2>
                    <p className="mt-3 whitespace-pre-line text-[14.5px] leading-[1.85] text-ink-600">
                      {product.about}
                    </p>
                  </>
                ) : (
                  <h2 className="mt-1.5 text-[22px] font-bold text-ink-900 sm:text-[25px]">
                    At a glance
                  </h2>
                )}

                <dl
                  className={cn(
                    "grid grid-cols-2 gap-2.5",
                    product.about ? "mt-6" : "mt-4",
                  )}
                >
                  <Fact icon={UserRound} label="Gender">
                    {product.gender || "—"}
                  </Fact>
                  <Fact icon={CalendarRange} label="Age">
                    {product.age ? `${product.age} years` : "—"}
                  </Fact>
                  <Fact icon={Tag} label="Category">
                    {category?.name || product.category || "—"}
                  </Fact>
                  <Fact icon={MapPin} label="Location">
                    {factLocation}
                  </Fact>
                  {product.terms ? (
                    <Fact icon={CheckCircle2} label="Terms" wide>
                      {product.terms}
                    </Fact>
                  ) : null}
                </dl>
              </section>

              {services.length ? (
                <section
                  className="border-t border-hairline p-5 sm:p-7 lg:px-8"
                  aria-labelledby="services-h"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-brand-600" aria-hidden="true" />
                    <h2
                      id="services-h"
                      className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink-800"
                    >
                      Services
                    </h2>
                  </div>
                  <ul className="mt-3.5 flex flex-wrap gap-2">
                    {services.map((s) => (
                      <li
                        key={s}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-[12.5px] font-semibold text-brand-800"
                      >
                        <span
                          className="size-1.5 rounded-full bg-brand-500"
                          aria-hidden="true"
                        />
                        {s}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* Direct contact / status panel */}
              <section className="border-t border-hairline bg-[#fbf8f1] p-5 sm:p-7 lg:px-8">
                {showsContact ? (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full border border-brand-200 bg-white text-brand-700">
                        <ShieldCheck className="size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-700">
                          Direct contact
                        </p>
                        <h2 className="mt-1 text-[21px] font-bold leading-tight text-ink-900">
                          Connect privately
                        </h2>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
                          Reach out directly on WhatsApp, phone
                          {product.telegram ? " or Telegram" : ""}.
                        </p>
                      </div>
                    </div>
                    <ContactActions
                      product={product}
                      size="lg"
                      showLabels
                      stackOnMobile
                      className="mt-5"
                    />
                    <p className="mt-3.5 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-ink-500">
                      <ShieldCheck
                        className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                        aria-hidden="true"
                      />
                      No account needed. We never ask for OTPs, passwords or bank
                      details.
                    </p>
                  </>
                ) : expired ? (
                  <>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-700">
                      Listing status
                    </p>
                    <h2 className="mt-1 text-[21px] font-bold leading-tight text-ink-900">
                      This ad has expired
                    </h2>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
                      This ad has expired, so its contact details are not
                      available. It will show them again after the advertiser
                      renews it as Golden or Premium.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-700">
                      Listing type
                    </p>
                    <h2 className="mt-1 text-[21px] font-bold leading-tight text-ink-900">
                      Free listing
                    </h2>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
                      This Free ad does not include contact details. Ads that
                      show a phone number, WhatsApp and Telegram are Golden and
                      Premium.
                    </p>
                  </>
                )}
              </section>
            </div>
          </div>
        </article>

        {/* ---- Related profiles in the same city ---- */}
        {related.length ? (
          <section className="mt-12 sm:mt-16" aria-labelledby="more-h">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-700">
                  Discover more
                </p>
                <h2
                  id="more-h"
                  className="mt-1.5 text-[24px] font-bold leading-tight text-ink-900 sm:text-[28px]"
                >
                  More profiles in {product.city}
                </h2>
              </div>
              <Link
                href={`/${product.categorySlug}/${slugify(product.city)}`}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-full border border-hairline bg-surface px-4 text-[12.5px] font-semibold text-ink-700 shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 sm:self-auto"
              >
                View all in {product.city} →
              </Link>
            </div>
            <ul className="mt-5 grid grid-cols-1 gap-3.5 xs:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <li key={r._id}>
                  <AdCardHorizontal product={r} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {/*
          Mobile sticky contact bar.

          Gated here as well as inside StickyContactBar, and that is not
          redundancy. StickyContactBar is a client component, so passing it the
          product makes Next serialise that object into the RSC payload in the
          page source - the phone number of a free or golden ad would be
          readable in the HTML even with no button rendering it. Creating no
          client element at all keeps the number out of the document.
        */}
      {showsContact ? (
        <div className="lg:hidden">
          <StickyContactBar
            product={{
              _id: product._id,
              title: product.title,
              adType: product.adType,
              contact: product.contact,
              whatsapp: product.whatsapp,
              telegram: product.telegram,
            }}
          />
        </div>
      ) : null}
    </>
  );
}

function Fact({ icon: Icon, label, children, wide = false }) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-[12px] border border-hairline bg-[#fbf9f5] p-3.5",
        wide && "col-span-2",
      )}
    >
      <dt className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-400">
        <Icon className="size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-1.5 break-anywhere text-[13.5px] font-medium leading-snug text-ink-800">
        {children}
      </dd>
    </div>
  );
}

/** Per-ad metadata. The product id is the only source of truth. */
export async function generateMetadata({ params }) {
  const { categorySlug, citySlug, productId } = await params;

  const raw = await getProductById(productId);
  if (!raw) {
    return buildMetadata({
      title: "Profile not found | apsara of india",
      description: "This profile is no longer available.",
      path: `/${categorySlug}/${citySlug}/details/${raw.slug || productId}`,
      noIndex: true,
    });
  }

  const product = withSlugs(raw);
  const category = getCategory(product.categorySlug);
  const expired = isExpiredAd(product);
  /**
   * Free ads carry no photo, and expired ads are not allowed to publish theirs,
   * so their social card falls back to the brand image instead of the ad's own
   * picture. Leaving it in would keep the photo published in og:image and in
   * the JSON-LD even though the gallery is gone - visible to anyone who reads
   * the page source or the share preview.
   */
  const images =
    expired || normalizeAdType(product.adType) === "free"
      ? []
      : imageUrls(product);
  const city = product.city || titleCaseFromSlug(citySlug);

  const title = `${product.title} in ${city} | apsara of india`;

  const description =
    product.about
      ?.replace(/\s+/g, " ")
      .trim()
      .substring(0, 158) ||
    (expired
      ? `${product.title} — ${category?.name || "profile"} listing in ${city}. This advertisement has expired.`
      : allowsContact(product.adType)
        ? `${product.title} — ${category?.name || "profile"} available in ${city}. Contact directly on WhatsApp, Telegram or phone.`
        : `${product.title} — ${category?.name || "profile"} available in ${city}.`);

  const keywords = [
    product.title,
    category?.name,
    city,
    product.state,
    product.location,
    product.category,
    "dating",
    "companionship",
  ]
    .filter(Boolean)
    .join(", ");

  /**
   * The canonical version of this ad is its parent city page, not the ad URL.
   *
   * Individual profiles are not index targets: they turn over with the catalogue,
   * so a search index full of them is mostly stale results. The city page is
   * where the inventory actually lives, and it is the page that should rank for
   * its city and category.
   *
   * Combined with `noIndex`, and with middleware sending crawlers to the same
   * city page, all three signals agree: this URL is not to be indexed, and this
   * is where its content belongs. The page still renders for a human who
   * followed a shared link - only its indexing is withdrawn.
   */
  const cityPath = `/${product.categorySlug}/${product.citySlug || slugify(product.city)}`;

  return buildMetadata({
    title,
    description,
    keywords,
    path: cityPath,
    image: images[0],
    type: "profile",
    noIndex: true,
    publishedTime: product.createdAt,
    modifiedTime: product.updatedAt,
  });
}
