import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Handshake,
  MapPin,
  Plus,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { HOME_INTRO } from "@/lib/content";
import { SITE_NAME, CONTACT } from "@/lib/site";
import { getAllCities } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import { buttonClasses } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/Card";
import { WhatsAppButton } from "@/components/contact/ContactActions";

export const metadata = buildMetadata({
  title: "About Us | apsara of india",
  description:
    "About apsara of india: India's premium dating and social classifieds directory. We are not an agency - we moderate ads, we never take a cut, and you contact people directly.",
  path: "/about",
  noIndex: false,
});

/** The city count is the only live number here, so one day's cache is plenty. */
export const revalidate = 3600;

const WE_DO = [
  "Run a free classifieds directory where independent people post their own ads",
  "Review every listing with a moderation check before it appears in search",
  "Take suspicious, scammy and illegal listings down when they are reported",
  "Let you browse, search and message without asking for ID or payment details",
  "Connect you directly over WhatsApp and phone — no middleman in the chain",
];

const WE_DONT = [
  "Act as an agency or broker, or represent anyone who lists here",
  "Arrange, guarantee or take part in any meeting",
  "Charge commission, a booking fee, or handle any payment between users",
  "Host reviews or ratings, or keep your chat on the site",
  "Vet every person behind a listing beyond a basic content moderation pass",
];

export default async function AboutPage() {
  // Never let a backend hiccup take the page down.
  const cities = await getAllCities().catch(() => []);

  // Marketing floor: with the API down we still show a real coverage figure.
  const stats = [
    {
      value: cities.length ? formatNumber(cities.length) : "100+",
      label: "Cities covered",
    },
    { value: "Free", label: "To post a listing" },
    { value: "0%", label: "Commission or middleman fees" },
    { value: "24–48 hrs", label: "Typical support reply" },
  ];

  return (
    <>
      {/* ---------------- Header ---------------- */}
      <section className="border-b border-hairline bg-white">
        <div className="container-page max-w-3xl py-12 sm:py-16">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-brand-800">
            <Handshake className="size-3.5" aria-hidden="true" />
            About the directory
          </p>
          <h1 className="text-[30px] font-extrabold leading-tight text-ink-900 sm:text-[38px]">
            About {SITE_NAME}
          </h1>
          <p className="mt-3.5 text-[15px] leading-[1.8] text-ink-600 sm:text-[16px]">
            We are a free classifieds board for India&apos;s dating and social
            connections — and nothing more. No agency, no commission, no
            bookings desk. People post, we moderate, you contact them directly.
          </p>
        </div>
      </section>

      {/* ---------------- Stats strip ---------------- */}
      <section className="border-b border-hairline bg-ink-900" aria-label="apsara of india at a glance">
        <ul className="container-page grid grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <li
              key={stat.label}
              className="px-2 py-7 text-center sm:px-4 lg:border-l lg:border-white/10 lg:first:border-l-0"
            >
              <p className="font-display text-[28px] font-bold leading-none text-brand-300 sm:text-[32px]">
                {stat.value}
              </p>
              <p className="mt-2 text-[12.5px] leading-snug text-white/65">
                {stat.label}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- Story ---------------- */}
      <section className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-[22px] font-extrabold leading-tight text-ink-900 sm:text-[26px]">
            {HOME_INTRO.heading}
          </h2>
          {HOME_INTRO.paragraphs.map((paragraph) => (
            <p
              key={paragraph.slice(0, 40)}
              className="mt-4 text-[15px] leading-[1.8] text-ink-600"
            >
              {paragraph}
            </p>
          ))}

          {HOME_INTRO.sections.map((section) => (
            <div key={section.title} className="mt-9">
              <h3 className="text-[18px] font-bold text-ink-900">
                <span aria-hidden="true">{section.icon}</span> {section.title}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {section.points.map((point) => (
                  <li
                    key={point.slice(0, 40)}
                    className="relative pl-5 text-[14.5px] leading-[1.8] text-ink-600 before:absolute before:left-0 before:top-[11px] before:size-1.5 before:rounded-full before:bg-brand-500"
                  >
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <p className="mt-9 text-[15px] leading-[1.8] text-ink-600">
            {HOME_INTRO.closing}
          </p>
        </div>
      </section>

      {/* ---------------- What we do / don't do ---------------- */}
      <section
        className="border-y border-hairline bg-white py-12 sm:py-16"
        aria-labelledby="about-compare-h"
      >
        <div className="container-page max-w-4xl">
          <SectionHeading
            eyebrow="Straight answers"
            title="What we do, what we don't"
            description="A directory is only worth anything if you know where its responsibility ends. Here is that line."
            align="center"
            className="mb-8"
          />

          <div className="grid gap-5 md:grid-cols-2">
            <div className="surface overflow-hidden">
              <div className="flex items-center gap-2.5 border-b border-hairline bg-success-soft px-5 py-3.5">
                <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />
                <h3
                  id="about-compare-h"
                  className="text-[15px] font-bold text-ink-900"
                >
                  What we do
                </h3>
              </div>
              <ul className="space-y-3 p-5">
                {WE_DO.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span className="text-[14px] leading-relaxed text-ink-600">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="surface overflow-hidden">
              <div className="flex items-center gap-2.5 border-b border-hairline bg-ink-50 px-5 py-3.5">
                <XCircle className="size-5 shrink-0 text-ink-400" aria-hidden="true" />
                <h3 className="text-[15px] font-bold text-ink-900">
                  What we don&apos;t do
                </h3>
              </div>
              <ul className="space-y-3 p-5">
                {WE_DONT.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <XCircle
                      className="mt-0.5 size-4 shrink-0 text-ink-300"
                      aria-hidden="true"
                    />
                    <span className="text-[14px] leading-relaxed text-ink-500">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Coverage + moderation ---------------- */}
      <section className="container-page py-12 sm:py-16" aria-labelledby="about-coverage-h">
        <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
          <div className="surface p-6">
            <span
              className="grid size-10 place-items-center rounded-[10px] bg-verified-soft text-verified"
              aria-hidden="true"
            >
              <MapPin className="size-5" />
            </span>
            <h3
              id="about-coverage-h"
              className="mt-4 text-[17px] font-bold text-ink-900"
            >
              India-wide coverage
            </h3>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">
              We organise every listing by state, city and locality, so you can
              search where you actually are instead of scrolling a national
              feed.{" "}
              {cities.length
                ? `Right now that is ${formatNumber(cities.length)} cities and counting.`
                : "New cities are added every week."}{" "}
              A profile from a small town gets the same free listing as one from
              Mumbai.
            </p>
          </div>

          <div className="surface p-6">
            <span
              className="grid size-10 place-items-center rounded-[10px] bg-whatsapp-soft text-whatsapp"
              aria-hidden="true"
            >
              <BadgeCheck className="size-5" />
            </span>
            <h3 className="mt-4 text-[17px] font-bold text-ink-900">
              Moderation, not a vetting agency
            </h3>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">
              Every ad is reviewed for the obvious stuff — content rules,
              duplicate spam, illegal services, leaked documents, contact details
              belonging to someone else. That is a content check, not a
              background check, and a listing can still be removed later if
              someone reports it.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="container-page pb-16 sm:pb-20" aria-labelledby="about-cta-h">
        <div className="overflow-hidden rounded-[14px] border border-hairline bg-white p-6 sm:p-9">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2
                id="about-cta-h"
                className="text-[20px] font-extrabold text-ink-900 sm:text-[23px]"
              >
                Two minutes to post. Zero to browse.
              </h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-600">
                Listing a profile is free and takes a couple of minutes. Just
                ask us something —{" "}
                <a
                  href={`mailto:${CONTACT.infoEmail}`}
                  className="break-anywhere font-semibold text-brand-700 hover:underline"
                >
                  {CONTACT.infoEmail}
                </a>
                .
              </p>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto lg:flex-col xl:flex-row">
              <Link
                href="/post-ad"
                className={buttonClasses("primary", "lg", "w-full lg:w-auto")}
              >
                <Plus className="size-4.5" aria-hidden="true" />
                Post a free ad
              </Link>
              <Link
                href="/contact"
                className={buttonClasses("secondary", "lg", "w-full lg:w-auto")}
              >
                <ShieldCheck className="size-4.5" aria-hidden="true" />
                Contact us
              </Link>
              <WhatsAppButton
                number={CONTACT.salesWhatsapp}
                title="apsara of india"
                text="Hi, I have a question about posting an ad on apsara of india."
                size="lg"
                fullWidth
                className="lg:w-auto xl:w-full"
              >
                WhatsApp us
              </WhatsAppButton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
