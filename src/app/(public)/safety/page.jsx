import Link from "next/link";
import {
  Ban,
  Heart,
  Lock,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Flag,
} from "lucide-react";
import { SAFETY_SECTIONS, SCAM_WARNINGS, FAQS } from "@/lib/content";
import { CONTACT } from "@/lib/site";
import { buildMetadata, faqSchema, JsonLd } from "@/lib/seo";
import { buttonClasses } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/Card";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";

export const metadata = buildMetadata({
  title: "Safety Tips & Community Guidelines | apsara of india",
  description:
    "Safety tips and community guidelines for apsara of india: 18+ rules, respect, how to spot payment and identity scams, what we remove, and how to report a profile.",
  path: "/safety",
  noIndex: false,
});

/**
 * SAFETY_SECTIONS ships an `icon` key, not a component, so the icon set can
 * live in data. One map, one tint per rule - all tints come from globals.css.
 */
const SAFETY_ICONS = {
  "18plus": { Icon: ShieldAlert, tint: "bg-brand-50 text-brand-700" },
  respect: { Icon: Heart, tint: "bg-whatsapp-soft text-whatsapp" },
  ban: { Icon: Ban, tint: "bg-danger-soft text-danger" },
  lock: { Icon: Lock, tint: "bg-verified-soft text-verified" },
  alert: { Icon: TriangleAlert, tint: "bg-warning-soft text-warning" },
};

export default function SafetyPage() {
  return (
    <>
      {/* The same 8 answers are also emitted as JSON-LD for rich results. */}
      <JsonLd data={faqSchema(FAQS)} />

      {/* ---------------- Header ---------------- */}
      <section className="border-b border-hairline bg-white">
        <div className="container-page max-w-3xl py-12 sm:py-16">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-brand-800">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            18+ adults only
          </p>
          <h1 className="text-[30px] font-extrabold leading-tight text-ink-900 sm:text-[38px]">
            Your Safety Matters
          </h1>
          <p className="mt-3.5 text-[15px] leading-[1.8] text-ink-600 sm:text-[16px]">
            apsara of india is a directory: we host the listing, we moderate it,
            and then you decide who to contact. Nobody here works for us, so
            nobody here can vouch for you. Read these five rules before you
            browse, meet anyone, or post an ad — and read our{" "}
            <Link
              href="/terms"
              className="font-semibold text-brand-700 hover:underline"
            >
              terms
            </Link>{" "}
            too.
          </p>
        </div>
      </section>

      {/* ---------------- Five rules ---------------- */}
      <section className="container-page py-12 sm:py-16" aria-labelledby="rules-h">
        <SectionHeading
          eyebrow="Community guidelines"
          title="Five rules, no exceptions"
          description="Every listing passes a moderation review. These are the standards it is reviewed against."
          className="mb-8"
        />

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SAFETY_SECTIONS.map((item) => {
            const config = SAFETY_ICONS[item.icon] || SAFETY_ICONS.lock;
            const Icon = config.Icon;
            return (
              <li
                key={item.title}
                className="surface p-5 transition-all hover:border-brand-300 hover:shadow-[var(--shadow-card-hover)]"
              >
                <span
                  className={`grid size-10 place-items-center rounded-[10px] ${config.tint}`}
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </span>
                <h3
                  id={item.icon === "18plus" ? "rules-h" : undefined}
                  className="mt-4 text-[16px] font-bold text-ink-900"
                >
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">
                  {item.body}
                </p>
              </li>
            );
          })}

          {/* Sixth tile points at the reporting route. */}
          <li className="surface flex flex-col justify-center bg-ink-900 p-5">
            <span
              className="grid size-10 place-items-center rounded-[10px] bg-brand-500/15 text-brand-300"
              aria-hidden="true"
            >
              <Flag className="size-5" />
            </span>
            <h3 className="mt-4 text-[16px] font-bold text-white">
              Reports are actioned
            </h3>
            <p className="mt-1.5 text-[14px] leading-relaxed text-white/70">
              Harassment, scams and illegal content get listings removed — not
              just hidden from one visitor.
            </p>
          </li>
        </ul>
      </section>

      {/* ---------------- Scam prevention ---------------- */}
      <section
        className="border-y border-hairline bg-white py-12 sm:py-16"
        aria-labelledby="scam-h"
      >
        <div className="container-page max-w-4xl">
          <SectionHeading
            eyebrow="Scam prevention"
            title="Signs of a scam, every time"
            description="These six patterns are behind almost every fraud attempt we see. Memorise them and you are already ahead."
            align="center"
            className="mb-8"
          />

          <div className="grid gap-4 md:grid-cols-2">
            {SCAM_WARNINGS.map((warning) => (
              <div
                key={warning.category}
                className="flex items-start gap-3.5 rounded-[10px] border border-hairline border-l-4 border-l-danger bg-white p-4"
              >
                <span
                  className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[8px] bg-danger-soft text-danger"
                  aria-hidden="true"
                >
                  <TriangleAlert className="size-4" />
                </span>
                <div className="min-w-0">
                  <h3
                    id={warning.category === "Payment Scams" ? "scam-h" : undefined}
                    className="text-[14.5px] font-bold text-ink-900"
                  >
                    {warning.category}
                  </h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-ink-600">
                    {warning.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 rounded-[10px] border border-hairline bg-ink-50 p-4 text-[13.5px] leading-relaxed text-ink-700">
            <strong className="font-semibold text-ink-900">
              If you have already paid:
            </strong>{" "}
            contact your bank or card issuer immediately, then report it to us
            so we can take the listing down — email{" "}
            <a
              href={`mailto:${CONTACT.infoEmail}`}
              className="break-anywhere font-semibold text-brand-700 underline"
            >
              {CONTACT.infoEmail}
            </a>
            . Never send an advance payment to &ldquo;release&rdquo; a service.
          </p>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section className="container-page py-12 sm:py-16" aria-labelledby="safety-faq-h">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="FAQ"
            title="Safety questions, answered"
            description="The questions moderators get asked most often."
            align="center"
            className="mb-8"
          />
          <h2 id="safety-faq-h" className="sr-only">
            Frequently asked questions about safety on apsara of india
          </h2>
          <FaqAccordion faqs={FAQS} />
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="container-page pb-16 sm:pb-20" aria-labelledby="safety-cta-h">
        <div className="overflow-hidden rounded-[14px] bg-ink-900 px-6 py-10 text-center sm:px-10 sm:py-12">
          <span
            className="mx-auto grid size-12 place-items-center rounded-[12px] bg-brand-500/15 text-brand-300"
            aria-hidden="true"
          >
            <Flag className="size-6" />
          </span>
          <h2
            id="safety-cta-h"
            className="mt-4 text-[22px] font-extrabold text-white sm:text-[26px]"
          >
            See something suspicious?
          </h2>
          <p className="mx-auto mt-2.5 max-w-lg text-[14.5px] leading-relaxed text-white/75">
            Report the profile, or tell us what happened. We action reports for
            harassment, scams and illegal content, and we will always tell you
            when a listing has been taken down.
          </p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/contact"
              className={buttonClasses("primary", "lg", "w-full sm:w-auto")}
            >
              Report it to us
            </Link>
            <Link
              href="/safety"
              className={buttonClasses("secondary", "lg", "w-full sm:w-auto")}
            >
              Re-read the safety tips
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
