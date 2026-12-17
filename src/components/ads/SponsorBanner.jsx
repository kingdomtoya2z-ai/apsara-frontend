import Image from "next/image";
import { Phone, MessageCircle } from "lucide-react";
import { withDialingCode } from "@/lib/phone";

/**
 * Admin-managed sponsor banner.
 *
 * The backend resolves the most specific record: location > city > category.
 * The record is fetched by the listing page in parallel with the ad query and
 * passed in, so the banner never adds a round trip to TTFB.
 *
 * Two placements, chosen by the caller:
 *
 *   "top"  - an inline block above the results on phones and tablets, where
 *            there is no right rail. Hidden from `lg` up.
 *   "rail" - the sticky right-hand column from laptop width (`lg`) up.
 *
 * The two are mutually exclusive by breakpoint, so the same banner appears
 * once and only once at any width.
 */
export function SponsorBanner({ banner, variant = "rail" }) {
  if (!banner?.imageUrl) return null;

  if (variant === "top") {
    return (
      <div className="mb-6 lg:hidden">
        <div className="mx-auto max-w-2xl lg:max-w-sm">
          <BannerCard banner={banner} />
        </div>
      </div>
    );
  }

  return (
    <aside className="hidden lg:block" aria-label="Sponsored listing">
      <div className="sticky top-28">
        <BannerCard banner={banner} />
      </div>
    </aside>
  );
}

function BannerCard({ banner }) {
  const callDigits = withDialingCode(banner.callNumber);
  const waDigits = withDialingCode(banner.whatsappNumber);

  return (
    <div className="surface overflow-hidden">
      <div className="relative h-[240px] w-full bg-ink-100 xl:h-[280px]">
        <Image
          src={banner.imageUrl}
          alt="Sponsored banner"
          fill
          sizes="(max-width: 1023px) 384px, 300px"
          className="object-cover object-top"
        />
      </div>
      {callDigits || waDigits ? (
        <div className="flex flex-col gap-2 p-3">
          {callDigits ? (
            <a
              href={`tel:+${callDigits}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-brand-500 px-4 text-[13px] font-semibold text-ink-900 transition-colors hover:bg-brand-400"
            >
              <Phone className="size-4" aria-hidden="true" />
              Call Now: {banner.callNumber}
            </a>
          ) : null}
          {waDigits ? (
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                "Hi, I would like to know more about your listing on apsara of india",
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-whatsapp px-4 text-[13px] font-semibold text-white transition-colors hover:bg-whatsapp-dark"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp: {banner.whatsappNumber}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
