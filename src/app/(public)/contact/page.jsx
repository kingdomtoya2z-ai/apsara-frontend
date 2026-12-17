import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { CONTACT, SITE_NAME } from "@/lib/site";
import { buildMetadata } from "@/lib/seo";
import { WhatsAppButton, CallButton } from "@/components/contact/ContactActions";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata = buildMetadata({
  title: "Contact Us | apsara of india",
  description:
    "Contact the apsara of india team. Send us a message, WhatsApp our support line or call us for help with a listing, coins, a report or anything else.",
  path: "/contact",
  noIndex: false,
});

const WHATSAPP_TEXT = "Hi, I need some help with apsara of india.";

export default function ContactPage() {
  return (
    <div className="container-page max-w-3xl py-12 sm:py-16">
      {/* ---------------- Header ---------------- */}
      <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-800">
        Support
      </p>
      <h1 className="text-[30px] font-extrabold leading-tight text-ink-900 sm:text-[36px]">
        Contact Us
      </h1>
      <h2 className="mt-3 text-[17px] font-bold text-ink-800 sm:text-[19px]">
        Get in touch with{" "}
        <Link href="/" className="text-brand-700 hover:underline">
          {SITE_NAME}
        </Link>
      </h2>
      <p className="mt-3 text-[15px] leading-[1.8] text-ink-600">
        Have questions, feedback, or need help? We&apos;re here for you. Fill
        out the form below, or reach us directly over email, WhatsApp or phone.
        We&apos;re a directory, not an agency — so we can&apos;t make or change an
        arrangement, but we can remove a bad listing and answer your questions.
      </p>

      {/* ---------------- Contact information ---------------- */}
      <section className="surface mt-8 overflow-hidden" aria-labelledby="contact-info-h">
        <div className="p-5 sm:p-6">
          <h2
            id="contact-info-h"
            className="text-[17px] font-extrabold text-ink-900"
          >
            Contact information
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-500">
            The fastest way to reach a moderator.
          </p>

          <dl className="mt-4">
            <InfoRow icon={Mail} label="Email">
              <a
                href={`mailto:${CONTACT.infoEmail}`}
                className="break-anywhere font-semibold text-brand-700 hover:underline"
              >
                {CONTACT.infoEmail}
              </a>
            </InfoRow>
            <InfoRow icon={MapPin} label="Location">
              {CONTACT.country}
            </InfoRow>
            <InfoRow icon={Phone} label="Support phone">
              <span className="break-anywhere">+{CONTACT.salesWhatsapp}</span>
            </InfoRow>
            <InfoRow icon={MessageCircle} label="Support WhatsApp">
              <span className="break-anywhere">+{CONTACT.salesWhatsapp}</span>
            </InfoRow>
          </dl>
        </div>

        <div className="border-t border-hairline bg-ink-50 p-5 sm:p-6">
          <h3 className="text-[14px] font-bold text-ink-900">
            Prefer to talk instead of typing?
          </h3>
          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
            <WhatsAppButton
              number={CONTACT.salesWhatsapp}
              title="apsara of india support"
              text={WHATSAPP_TEXT}
              fullWidth
            >
              WhatsApp support
            </WhatsAppButton>
            <CallButton
              number={CONTACT.supportPhoneTel}
              title={CONTACT.supportPhoneDisplay}
              fullWidth
            >
              Call {CONTACT.supportPhoneDisplay}
            </CallButton>
          </div>
        </div>
      </section>

      {/* ---------------- Form ---------------- */}
      <section
        className="surface mt-6 overflow-hidden"
        aria-labelledby="contact-form-h"
      >
        <div className="h-1.5 bg-brand-500" aria-hidden="true" />
        <div className="p-5 sm:p-6 md:p-8">
          <h2
            id="contact-form-h"
            className="text-[18px] font-extrabold text-ink-900"
          >
            Send us a message
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">
            Report a suspicious profile, ask about coins, or tell us what we
            could do better. We read every message.
          </p>

          <div className="mt-5">
            <ContactForm />
          </div>

          <p className="mt-5 flex items-start gap-2.5 rounded-[10px] bg-brand-50 px-3.5 py-3 text-[13px] leading-relaxed text-ink-700">
            <Clock
              className="mt-0.5 size-4 shrink-0 text-brand-700"
              aria-hidden="true"
            />
            <span>
              We usually respond within 24–48 hours. Thanks for reaching out!
            </span>
          </p>
        </div>
      </section>

      {/* ---------------- Elsewhere on the site ---------------- */}
      <nav
        className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13.5px] text-ink-500"
        aria-label="Related pages"
      >
        <Link href="/about" className="font-medium hover:text-brand-700">
          About us
        </Link>
        <span className="text-ink-300" aria-hidden="true">
          ·
        </span>
        <Link href="/terms" className="font-medium hover:text-brand-700">
          Terms
        </Link>
        <span className="text-ink-300" aria-hidden="true">
          ·
        </span>
        <Link href="/privacy-policy" className="font-medium hover:text-brand-700">
          Privacy Policy
        </Link>
      </nav>
    </div>
  );
}

/** Label / value pair. Mirrors the InfoRow pattern on the ad detail page. */
function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-hairline py-3 last:border-b-0">
      <dt className="flex shrink-0 items-center gap-2 text-[13px] font-semibold text-ink-500">
        <Icon className="size-4 text-ink-400" aria-hidden="true" />
        {label}
      </dt>
      <dd className="text-right text-[13.5px] text-ink-800">{children}</dd>
    </div>
  );
}
