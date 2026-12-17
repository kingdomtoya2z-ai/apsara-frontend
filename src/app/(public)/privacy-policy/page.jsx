import Link from "next/link";
import { Lock } from "lucide-react";
import { CONTACT, SITE_NAME } from "@/lib/site";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Privacy Policy | apsara of india",
  description:
    "Privacy Policy for apsara of india: what we collect, what we never collect, cookies and analytics, data sharing, your choices, SSL security and how to contact us.",
  path: "/privacy-policy",
  noIndex: false,
});

/** Kept verbatim from the React app. */
const LAST_UPDATED = "January 1, 2026";

export default function PrivacyPolicyPage() {
  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      {/* ---------------- Document header ---------------- */}
      <div className="flex items-center gap-3">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-brand-50 text-brand-700"
          aria-hidden="true"
        >
          <Lock className="size-5" />
        </span>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
          Legal
        </p>
      </div>

      <h1 className="mt-3.5 text-[28px] font-extrabold leading-tight text-ink-900 sm:text-[34px]">
        Privacy Policy
      </h1>
      <p className="mt-2 text-[15px] text-ink-600">
        Privacy Policy for{" "}
        <Link href="/" className="font-semibold text-brand-700 hover:underline">
          {SITE_NAME}
        </Link>
      </p>
      <p className="mt-1 text-[13px] text-ink-500">
        <strong className="font-semibold text-ink-700">Last Updated:</strong>{" "}
        {LAST_UPDATED}
      </p>

      <div className="surface mt-7 p-5 sm:p-7 md:p-9">
        <p className="text-[15px] leading-[1.8] text-ink-600">
          At {SITE_NAME}, your privacy matters to us. This Privacy Policy
          explains how we handle information when you visit our website or
          interact with our platform. By using {SITE_NAME}, you agree to the
          practices described here.
        </p>

        <LegalSection title="1. Nature of Our Platform">
          <p>
            {SITE_NAME} is purely an independent advertising platform. We do
            not collect, store, or process personal information from visitors
            or advertisers beyond what is strictly necessary for basic website
            functionality.
          </p>
        </LegalSection>

        <LegalSection title="2. Information We Do NOT Collect">
          <p>
            You do <strong>not</strong> need to create an account or provide
            any identity documents to browse the site. Specifically, we never
            collect or request:
          </p>
          <LegalList
            items={[
              <>
                Identity documents of any kind — no Aadhaar, PAN, passport,
                voter ID, or selfie ID checks, ever.
              </>,
              <>
                Payment card numbers, CVVs, UPI PINs, or bank account details.
                Payments for coin packages are arranged with you directly, not
                through us.
              </>,
              <>
                OTPs, passwords, or PINs. <strong>Nobody on this site should
                ever ask you for these.</strong>
              </>,
              <>
                Reviews, ratings, or comments about other profiles — we do not
                have such features.
              </>,
            ]}
          />
          <p>
            All profiles, contact details (phone/WhatsApp/Telegram), images, and
            descriptions are posted directly and solely by independent
            advertisers. We do not store or manage this data on your behalf.
          </p>
          <p>
            We also <strong>never sell, rent, or trade</strong> your data. If
            you are an advertiser, your listing details are public by design —
            that is the entire point of a classifieds directory — and only you
            control them.
          </p>
        </LegalSection>

        <LegalSection title="3. Information Automatically Collected">
          <p>Like most websites, we automatically receive limited standard information from your browser:</p>
          <LegalList
            items={[
              <>
                <strong>Log Data:</strong> IP address, browser type, device
                information, referring page, and date/time of visit.
              </>,
              <>
                <strong>Cookies &amp; Analytics:</strong> We use essential
                cookies for basic site functionality and anonymous analytics
                tools (such as Google Analytics) to understand general traffic
                patterns (e.g., number of visitors, popular cities). No
                personal identification is linked to this data.
              </>,
            ]}
          />
          <p>
            <strong>What is stored on your own device:</strong> if you create
            an account, we keep your authentication token and refresh token in
            your browser&apos;s local storage so you stay logged in, and we
            store an age-verification cookie on your device so the 18+ gate is
            not shown on every visit. Both stay on your device only, and both
            are cleared when you log out or clear your browser data.
          </p>
          <p>
            These help us improve site performance and user experience but do
            not track individual users across other websites.
          </p>
        </LegalSection>

        <LegalSection title="4. How We Use Collected Information">
          <p>Any automatically collected data is used only to:</p>
          <LegalList
            items={[
              <>Maintain and improve website functionality</>,
              <>
                Analyze anonymous traffic trends (e.g., which cities are most
                viewed)
              </>,
              <>Detect and prevent technical issues or abuse</>,
            ]}
          />
          <p>
            We do <strong>not</strong> use it for marketing, profiling, or
            sharing with third parties for advertising purposes.
          </p>
        </LegalSection>

        <LegalSection title="5. Information Sharing">
          <p>
            We do <strong>not</strong> sell, share, or disclose your personal
            information. Where a service provider is strictly required to run
            the platform — for example our hosting provider, our email provider
            for contact-form messages, or our analytics provider — it processes
            that data on our instructions only.
          </p>
          <p>
            Advertiser-provided contact details (e.g., WhatsApp links or phone
            numbers) are displayed publicly as submitted by them. Any
            communication you initiate using those details is directly between
            you and the advertiser — we are not involved and do not receive
            copies.
          </p>
        </LegalSection>

        <LegalSection title="6. Your Choices">
          <LegalList
            items={[
              <>You can browse anonymously without providing any information</>,
              <>
                You can disable cookies in your browser settings (though some
                site features may be limited)
              </>,
              <>You can use private/incognito mode for added privacy</>,
              <>
                If you have an account, logging out and clearing your browser
                storage removes your session tokens from your device
              </>,
            ]}
          />
        </LegalSection>

        <LegalSection title="7. Security">
          <p>
            We use standard security measures — SSL/TLS encryption on every
            page you load, plus secure hosting — to protect the website.
            However, no online platform is 100% secure. You use the site at your
            own risk.
          </p>
        </LegalSection>

        <LegalSection title="8. Children's Privacy">
          <p>
            {SITE_NAME} is strictly for adults aged 18 and above. We do not
            knowingly collect any information from minors. If you believe a
            minor has accessed the site, please{" "}
            <a
              href={`mailto:${CONTACT.infoEmail}`}
              className="break-anywhere font-semibold text-brand-700 hover:underline"
            >
              contact us
            </a>{" "}
            immediately.
          </p>
        </LegalSection>

        <LegalSection title="9. Changes to This Policy">
          <p>
            We may update this Privacy Policy occasionally. Changes will be
            posted here with an updated &quot;Last Updated&quot; date. Continued
            use of the site means you accept the updated terms.
          </p>
        </LegalSection>

        <LegalSection title="10. Contact Us">
          <p>
            If you have questions about this Privacy Policy or our practices,
            feel free to reach out:{" "}
            <strong>Email:</strong>{" "}
            <a
              href={`mailto:${CONTACT.infoEmail}`}
              className="break-anywhere font-semibold text-brand-700 hover:underline"
            >
              {CONTACT.infoEmail}
            </a>
            , or use the{" "}
            <Link
              href="/contact"
              className="font-semibold text-brand-700 hover:underline"
            >
              contact form
            </Link>
            .
          </p>
          <h3 className="pt-1 text-[16px] font-bold text-ink-900">
            Thank you for trusting us
          </h3>
          <p>
            Thank you for trusting {SITE_NAME}. We keep things simple,
            transparent, and privacy-focused. Stay safe!
          </p>
        </LegalSection>
      </div>

      {/* ---------------- Related pages ---------------- */}
      <nav
        className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13.5px] text-ink-500"
        aria-label="Related pages"
      >
        <Link href="/terms" className="font-medium hover:text-brand-700">
          Terms &amp; Conditions
        </Link>
        <span className="text-ink-300" aria-hidden="true">
          ·
        </span>
        <Link href="/contact" className="font-medium hover:text-brand-700">
          Contact Us
        </Link>
      </nav>
    </div>
  );
}

/** One numbered clause: h2 heading + readable 15px / 1.8 body in ink-600. */
function LegalSection({ title, children }) {
  return (
    <section className="mt-7">
      <h2 className="text-[17px] font-bold leading-snug text-ink-900 sm:text-[18px]">
        {title}
      </h2>
      <div className="mt-2.5 space-y-3.5 text-[15px] leading-[1.8] text-ink-600">
        {children}
      </div>
    </section>
  );
}

/** Bullets inside a clause. Items are nodes so lead-ins can be bold. */
function LegalList({ items }) {
  return (
    <ul className="list-disc space-y-2.5 ps-5 marker:text-brand-500">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
