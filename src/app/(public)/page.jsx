import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PUBLIC_CATEGORIES } from "@/lib/categories";
import { BRAND, SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import {
  FAQS,
  TRUST_POINTS,
  SCAM_WARNINGS,
  PROMO_MESSAGES,
  HOME_INTRO,
} from "@/lib/content";
import { getAllCities, getAllLocations, getTopCityTiles } from "@/lib/api";
import { faqSchema, JsonLd } from "@/lib/seo";
import { Suspense } from "react";
import { HeroSearch } from "@/components/search/HeroSearch";
import { MarqueeStrip } from "@/components/marketing/MarqueeStrip";
import { ScamAlert } from "@/components/marketing/ScamAlert";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { CityTiles } from "@/components/marketing/CityTiles";
import { HeroArt } from "@/components/marketing/HeroArt";

export const revalidate = 120;

const TRUST_ICONS = {
  whatsapp: MessageCircle,
  verified: ShieldCheck,
  success: Sparkles,
  brand: Search,
};

const TRUST_TINTS = {
  brand: "border-brand-300/70 bg-brand-50 text-brand-700",
  whatsapp: "border-whatsapp/20 bg-whatsapp-soft text-whatsapp",
  verified: "border-verified/20 bg-verified-soft text-verified",
  success: "border-success/20 bg-success-soft text-success",
};

/**
 * Home page.
 *
 * Editorial navy-and-ivory lookbook style: a dark navy hero with the search
 * bar in a framed white card, a navy marquee, a gold-ruled trust panel, an asymmetric
 * category showcase, city tiles, safety notice, two-column long-form copy
 * and a split FAQ.
 *
 * Order is deliberate: hero answers what/why/what-next, the trust strip builds
 * credibility, cities and categories drive discovery, then long-form copy and
 * FAQ close out for SEO. `<LatestAds />` continues to be intentionally not
 * rendered here.
 */
export default async function HomePage() {
  const [cities, taxonomy, topCityTiles] = await Promise.all([
    getAllCities().catch(() => []),
    getAllLocations().catch(() => []),
    // Only cities an admin marked top AND gave an image. No fallback list: if
    // nothing is marked, the section simply does not render.
    getTopCityTiles().catch(() => []),
  ]);

  const singleCategory = PUBLIC_CATEGORIES.length === 1;

  return (
    <>
      {/* FAQ answers are also emitted as JSON-LD for rich results. */}
      <JsonLd data={faqSchema(FAQS)} />

      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden border-b border-white/10 bg-ink-900">
        <HeroArt />

        <div className="container-page relative py-11 sm:py-16 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-14">
            <div>
              <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-brand-300">
                <span className="h-px w-9 bg-brand-500" aria-hidden="true" />
                {SITE_TAGLINE}
              </p>
              <h1 className="mt-4 font-display text-[43px] font-bold leading-[1.02] tracking-[-0.02em] text-white sm:text-[58px] lg:text-[68px]">
                apsara <span className="italic text-brand-300">of india</span>
              </h1>
              <p className="mt-4 font-display text-[22px] italic leading-snug text-brand-100/85 sm:text-[26px]">
                Meet. Connect. Your&nbsp;Way.
              </p>

              {/* Search sits directly under the headline in a framed card: it
                  is the primary action on this page. */}
              <Suspense
                fallback={
                  <div
                    className="mt-7 h-[68px] w-full animate-pulse rounded-[18px] bg-white/10 ring-1 ring-white/15"
                    role="status"
                    aria-label="Loading search"
                  />
                }
              >
                <HeroSearch
                  taxonomy={taxonomy}
                  cities={cities}
                  className="mt-7 rounded-[18px] border border-white/15 bg-white p-2 shadow-[0_18px_50px_rgb(0_0_0_/_0.35)]"
                />
              </Suspense>

              <ul className="mt-5 flex flex-wrap gap-2">
                {PUBLIC_CATEGORIES.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/${c.slug}`}
                      className="inline-flex h-9 items-center rounded-full border border-white/20 bg-white/[0.06] px-4 text-[13px] font-semibold text-brand-100 backdrop-blur-sm transition-colors hover:border-brand-500 hover:bg-brand-500 hover:text-ink-900"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Editorial emblem panel, laptop-and-up only so phones keep the
                search bar high on the first screen. */}
            <div className="relative mx-auto hidden w-full max-w-[380px] lg:block">
              <div className="relative overflow-hidden rounded-[28px] border border-brand-500/35 bg-white/[0.04] p-3 shadow-[0_28px_80px_rgb(0_0_0_/_0.42)] backdrop-blur-sm">
                <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#1d2d49] via-[#203150] to-[#101b2d] px-6 pb-8 pt-9 text-center">
                  <div
                    className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full bg-brand-500/20 blur-2xl"
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-7 top-7 bottom-28 rounded-full border border-brand-400/20"
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-12 top-12 bottom-32 rounded-full border border-rose-300/15"
                    aria-hidden="true"
                  />
                  <div className="relative mx-auto grid size-40 place-items-center overflow-hidden rounded-full bg-white p-2.5 ring-1 ring-brand-300/60 sm:size-44">
                    <Image
                      src={BRAND.logo}
                      alt=""
                      width={BRAND.logoWidth}
                      height={BRAND.logoHeight}
                      priority
                      fetchPriority="high"
                      sizes="176px"
                      className="size-full object-contain"
                    />
                  </div>
                  <p className="relative mt-5 font-display text-[23px] font-semibold italic text-brand-100">
                    apsara of india
                  </p>
                  <p className="relative mt-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-white/50">
                    {SITE_TAGLINE}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Promo marquee ---------------- */}
      <MarqueeStrip messages={PROMO_MESSAGES} />

      {/* ---------------- Trust strip ---------------- */}
      <section className="bg-canvas pt-10 sm:pt-12" aria-label="Why use us">
        <div className="container-page">
          <ul className="surface grid grid-cols-2 gap-x-5 gap-y-7 rounded-[22px] px-5 py-7 sm:px-8 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-hairline lg:py-8">
            {TRUST_POINTS.map((point) => {
              const Icon = TRUST_ICONS[point.tone] || Search;
              const tint = TRUST_TINTS[point.tone] || TRUST_TINTS.brand;
              return (
                <li
                  key={point.title}
                  className="flex flex-col items-start gap-3 lg:px-6 lg:first:pl-0 lg:last:pr-0"
                >
                  <span
                    className={`grid size-11 shrink-0 place-items-center rounded-full border ${tint}`}
                    aria-hidden="true"
                  >
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[17px] font-bold leading-snug text-ink-900">
                      {point.title}
                    </h2>
                    <p className="mt-0.5 text-[13px] leading-snug text-ink-500">
                      {point.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ---------------- Categories ---------------- */}
      <section className="container-page py-12 sm:py-16" aria-labelledby="cats-h">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-700">
              Browse the directory
            </p>
            <h2 className="mt-2 font-display text-[31px] font-bold leading-tight text-ink-900 sm:text-[40px]">
              What are you looking for?
            </h2>
          </div>
          <p className="max-w-sm text-[14px] leading-relaxed text-ink-500 sm:text-right">
            See every active profile in your city.
          </p>
        </div>

        {singleCategory ? (
          <Link
            href={`/${PUBLIC_CATEGORIES[0].slug}`}
            className="group relative mt-7 grid overflow-hidden rounded-[24px] border border-hairline bg-white shadow-[var(--shadow-card)] transition-all hover:border-brand-300 hover:shadow-[var(--shadow-card-hover)] lg:grid-cols-[1.05fr_0.95fr]"
          >
            <div className="relative min-h-[230px] overflow-hidden bg-ink-100 sm:min-h-[320px] lg:min-h-[430px]">
              <Image
                src={PUBLIC_CATEGORIES[0].image}
                alt={PUBLIC_CATEGORIES[0].name}
                fill
                sizes="(max-width: 1023px) 100vw, 55vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                loading="lazy"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-ink-900/45 via-transparent to-transparent"
                aria-hidden="true"
              />
              <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink-800 backdrop-blur">
                01 — Featured category
              </span>
            </div>
            <div className="relative flex flex-col justify-center overflow-hidden p-6 sm:p-9 lg:p-12">
              <span
                className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full border border-brand-200/80"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute -right-6 -top-6 size-32 rounded-full border border-rose-200/70"
                aria-hidden="true"
              />
              <h3
                id={PUBLIC_CATEGORIES[0].slug === "call-girls" ? "cats-h" : undefined}
                className="relative font-display text-[32px] font-bold leading-tight text-ink-900 transition-colors group-hover:text-brand-700 sm:text-[42px]"
              >
                {PUBLIC_CATEGORIES[0].name}
              </h3>
              <p className="relative mt-3 max-w-md text-[14.5px] leading-relaxed text-ink-600">
                {PUBLIC_CATEGORIES[0].blurb}
              </p>
              <span className="relative mt-6 inline-flex h-12 w-fit items-center gap-2 rounded-[10px] bg-brand-500 px-6 text-[14.5px] font-semibold text-ink-900 shadow-sm transition-colors group-hover:bg-ink-900 group-hover:text-white">
                Browse {PUBLIC_CATEGORIES[0].name.toLowerCase()} profiles
                <ArrowRight className="size-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PUBLIC_CATEGORIES.map((category, i) => (
              <Link
                key={category.slug}
                href={`/${category.slug}`}
                className="group surface overflow-hidden transition-all hover:border-brand-300 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="relative h-52 overflow-hidden bg-ink-100">
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 400px"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-ink-900/50 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                </div>
                <div className="p-5">
                  <h3
                    id={category.slug === "call-girls" ? "cats-h" : undefined}
                    className="font-display text-[21px] font-bold text-ink-900 transition-colors group-hover:text-brand-700"
                  >
                    {category.name}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
                    {category.blurb}
                  </p>
                  <span className="mt-3.5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand-700">
                    Browse {category.name.toLowerCase()} profiles
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ---------------- Latest ads ----------------
          Intentionally not rendered (kept from the original order): the page
          moves from city tiles into the safety notice below. */}

      {/* ---------------- Cities ----------------
          Admin-curated: only cities flagged top with an uploaded image. */}
      <CityTiles cities={topCityTiles} />

      {/* ---------------- Scam alert ---------------- */}
      <div className="container-page py-7 sm:py-9">
        <ScamAlert warnings={SCAM_WARNINGS} />
      </div>

      {/* ---------------- Long-form SEO copy ---------------- */}
      <section className="border-b border-hairline bg-white py-14 sm:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-14">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-700">
              Welcome to {SITE_NAME}
            </p>
            <h2 className="mt-3 font-display text-[30px] font-bold leading-[1.15] text-ink-900 sm:text-[38px]">
              {HOME_INTRO.heading}
            </h2>
            <span
              className="mt-5 block h-px w-16 bg-brand-500"
              aria-hidden="true"
            />
            <p className="mt-5 text-[15px] leading-[1.8] text-ink-600">
              {HOME_INTRO.closing}
            </p>
          </div>

          <div>
            {HOME_INTRO.paragraphs.map((p, i) => (
              <p
                key={p.slice(0, 48)}
                className={
                  i === 0
                    ? "text-[15px] leading-[1.8] text-ink-600"
                    : "mt-4 text-[15px] leading-[1.8] text-ink-600"
                }
              >
                {p}
              </p>
            ))}

            <div className="mt-8 grid gap-7 sm:grid-cols-2">
              {HOME_INTRO.sections.map((section, idx) => (
                <div
                  key={section.title}
                  className={
                    idx === HOME_INTRO.sections.length - 1 && idx % 2 === 0
                      ? "sm:col-span-2"
                      : undefined
                  }
                >
                  <h3 className="flex items-center gap-2 font-display text-[20px] font-bold text-ink-900">
                    <span className="mr-0.5" aria-hidden="true">
                      {section.icon}
                    </span>
                    {section.title}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {section.points.map((point) => (
                      <li
                        key={point.slice(0, 40)}
                        className="relative pl-4 text-[14px] leading-[1.75] text-ink-600 before:absolute before:left-0 before:top-[10px] before:size-1.5 before:rounded-full before:bg-brand-500"
                      >
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section className="container-page py-14 sm:py-20" aria-labelledby="faq-h">
        <div className="grid gap-9 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-14">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-700">
              FAQ
            </p>
            <h2
              id="faq-h"
              className="mt-2 font-display text-[32px] font-bold leading-tight text-ink-900 sm:text-[40px]"
            >
              Frequently asked questions
            </h2>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink-500">
              Answers to the things people ask us most.
            </p>
          </div>
          <FaqAccordion faqs={FAQS} />
        </div>
      </section>
    </>
  );
}
