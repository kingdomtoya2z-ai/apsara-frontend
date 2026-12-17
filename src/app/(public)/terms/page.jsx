import Link from "next/link";
import { Scale } from "lucide-react";
import { CONTACT, SITE_NAME } from "@/lib/site";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Terms and Conditions | apsara of india",
  description:
    "Terms and conditions for apsara of india, India's premium dating and social classifieds directory. Age requirement, what the site is and is not, acceptable use, ownership and liability.",
  path: "/terms",
  noIndex: false,
});

/** Kept verbatim from the React app. */
const LAST_UPDATED = "January 1, 2026";

export default function TermsPage() {
  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      {/* ---------------- Document header ---------------- */}
      <div className="flex items-center gap-3">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-brand-50 text-brand-700"
          aria-hidden="true"
        >
          <Scale className="size-5" />
        </span>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
          Legal
        </p>
      </div>

      <h1 className="mt-3.5 text-[28px] font-extrabold leading-tight text-ink-900 sm:text-[34px]">
        Terms and Conditions
      </h1>
      <p className="mt-2 text-[15px] text-ink-600">
        Terms and Conditions for{" "}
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
          <strong className="font-semibold text-ink-800">Contact Us:</strong> If
          you have any questions, feel free to email us at{" "}
          <a
            href={`mailto:${CONTACT.contactEmail}`}
            className="break-anywhere font-semibold text-brand-700 hover:underline"
          >
            {CONTACT.contactEmail}
          </a>
          .
        </p>
        <p className="mt-4 text-[15px] leading-[1.8] text-ink-600">
          Hey there, thanks for visiting our site! Before you browse around or
          use any features, please take a moment to read these terms. By
          sticking around and using the website, you&apos;re basically saying
          you&apos;re cool with everything written here. If something
          doesn&apos;t sit right with you, it&apos;s best to head out now.
        </p>

        <LegalSection title="Who Can Use This Site">
          <p>
            You need to be at least <strong>18 years old</strong> (or whatever
            the legal adult age is where you live) to hang out here. We have{" "}
            <strong>adult content</strong> — stuff like photos, descriptions,
            and listings that are meant only for grown-ups. By continuing,
            you&apos;re confirming you&apos;re old enough and that it&apos;s
            okay for you to see this kind of material in your area.
          </p>
        </LegalSection>

        <LegalSection title="What's This Site All About?">
          <p>
            This is just an <strong>online directory</strong> where independent
            people can list their companionship or entertainment services.
            We&apos;re not an agency, we don&apos;t manage anyone, and we
            don&apos;t arrange meetings or anything like that. Everything here
            comes straight from the people posting their own ads — they&apos;re
            responsible for what they say and show. We don&apos;t check or
            verify every detail in the listings, so use your own judgment when
            contacting anyone. Any arrangements you make are totally between
            you and them — we have zero involvement.
          </p>
        </LegalSection>

        <LegalSection title="Important Heads-Up">
          <LegalList
            items={[
              <>
                All the info, photos, and text on here are for entertainment
                and informational purposes only. We can&apos;t promise
                everything is 100% accurate or up-to-date.
              </>,
              <>
                We&apos;re not responsible for what happens if you decide to
                meet someone or use their services. You take full
                responsibility for your own choices and safety.
              </>,
              <>
                Private adult activities between consenting adults are your
                business, but make sure you&apos;re following all local laws. We
                don&apos;t encourage or support anything illegal.
              </>,
            ]}
          />
        </LegalSection>

        <LegalSection title="How You Should Use the Site">
          <LegalList
            items={[
              <>Be respectful — no harassment, spam, or anything shady.</>,
              <>Don&apos;t copy or steal content from the site without asking.</>,
              <>If you&apos;re posting a listing, keep it honest and legal.</>,
            ]}
          />
          <p>
            We can remove any listing or block access anytime if something seems
            off — no questions asked.
          </p>
        </LegalSection>

        <LegalSection title="Our Privacy Practices">
          <p>
            Your privacy matters to us. Check out our separate{" "}
            <Link
              href="/privacy-policy"
              className="font-semibold text-brand-700 hover:underline"
            >
              Privacy Policy
            </Link>{" "}
            for details on how we handle any info you share.
          </p>
        </LegalSection>

        <LegalSection title="Ownership Stuff">
          <p>
            All the design, logos, and site setup belong to us (or whoever we
            licensed them from). You can&apos;t use them without permission.
          </p>
        </LegalSection>

        <LegalSection title="No Guarantees Here">
          <p>
            We do our best to keep the site running smoothly, but it&apos;s
            provided &quot;as is.&quot; We can&apos;t promise it&apos;ll
            always work perfectly, be error-free, or never go down.
          </p>
        </LegalSection>

        <LegalSection title="Liability Note">
          <p>
            We&apos;re not liable for any issues, losses, or problems that
            come from using the site — whether direct or indirect. This
            includes stuff like misunderstandings from listings or anything
            else.
          </p>
        </LegalSection>

        <LegalSection title="Indian Laws Apply">
          <p>
            These terms follow the laws of India (specifically Delhi
            jurisdiction). If there&apos;s any dispute, it&apos;ll be handled
            there.
          </p>
        </LegalSection>

        <LegalSection title="We Might Update This">
          <p>
            Things change, so we may tweak these terms from time to time. The
            latest version will be posted here with the update date. Keep
            checking back if you&apos;re a regular visitor.
          </p>

          <h3 className="pt-1 text-[16px] font-bold text-ink-900">
            Thanks for reading
          </h3>
          <p>
            Thanks for understanding — we want everyone to have a safe and
            enjoyable experience. If you&apos;ve got questions, drop us an
            email!
          </p>
          <p>
            By continuing to use the site, you&apos;re agreeing to all this.
            Stay safe out there!
          </p>
        </LegalSection>
      </div>

      {/* ---------------- Related pages ---------------- */}
      <nav
        className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13.5px] text-ink-500"
        aria-label="Related pages"
      >
        <Link href="/privacy-policy" className="font-medium hover:text-brand-700">
          Privacy Policy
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

/** One clause: h2 heading + readable 15px / 1.8 body in ink-600. */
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
