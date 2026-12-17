import { Phone } from "lucide-react";
import { WhatsAppLogo } from "@/components/contact/WhatsAppLogo";
import { TelegramLogo } from "@/components/contact/TelegramLogo";
import { cn } from "@/lib/utils";
import { allowsContact } from "@/lib/adRules";
import { withDialingCode } from "@/lib/phone";
import { telegramHref } from "@/lib/telegram";

/** wa.me link. Prefilled text matches the React app's banner wording. */
export function whatsappHref(number, text) {
  const digits = withDialingCode(number);
  if (!digits) return null;
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function telHref(number) {
  const digits = withDialingCode(number);
  if (!digits) return null;
  return `tel:+${digits}`;
}

/** Green WhatsApp CTA. */
export function WhatsAppButton({
  number,
  title,
  text,
  size = "md",
  className,
  fullWidth = false,
  prefilledText = true,
  iconOnly = false,
  showLabels = false,
  children,
}) {
  const href = whatsappHref(number, prefilledText ? text : undefined);
  const label = children || "WhatsApp";

  if (!href) {
    return (
      <span
        className={cn(
          "inline-flex h-11 cursor-not-allowed items-center justify-center gap-2 rounded-[10px] bg-ink-100 px-5 text-sm font-semibold text-ink-400",
          iconOnly && "size-9 shrink-0 rounded-full p-0 sm:size-10",
          fullWidth && "w-full",
          className,
        )}
        aria-disabled="true"
      >
        <WhatsAppLogo size="md" />
        <span className={iconOnly ? "sr-only" : "hidden lg:inline"}>{label}</span>
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on WhatsApp${title ? ` with ${title}` : ""}`}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold text-white transition-colors",
        "bg-whatsapp hover:bg-whatsapp-dark active:bg-whatsapp-dark",
        size === "sm"
          ? "h-9 px-3.5 text-[13px] rounded-[8px] lg:px-4"
          : size === "lg"
            ? "h-12 px-4 text-[14px] rounded-[10px] sm:h-13 sm:px-6 sm:text-[15px]"
            : "h-11 px-5 text-sm rounded-[10px]",
        // Icon-only is the compact form used in the listing row, where the
        // actions sit in a corner rather than spanning the card.
        iconOnly && "size-9 shrink-0 rounded-full p-0 sm:size-10",
        fullWidth && "w-full",
        className,
      )}
    >
      <WhatsAppLogo size={size} />
      {/* Icon-only listing cards hide the label visually but keep it for
          screen readers. Full contact panels opt in with `showLabels`. */}
      <span
        className={
          iconOnly ? "sr-only" : showLabels ? "inline" : "hidden lg:inline"
        }
      >
        {label}
      </span>
    </a>
  );
}

/**
 * Blue Telegram CTA. Optional: the ad form only collects a Telegram handle when
 * the advertiser wants one, so callers simply omit this button when the ad has
 * none. Shares the WhatsApp button's sizing so a row of three stays aligned.
 */
export function TelegramButton({
  number,
  title,
  text,
  size = "md",
  className,
  fullWidth = false,
  prefilledText = true,
  iconOnly = false,
  showLabels = false,
  children,
}) {
  const href = telegramHref(number, prefilledText ? text : undefined);
  const label = children || "Telegram";

  if (!href) {
    return (
      <span
        className={cn(
          "inline-flex h-11 cursor-not-allowed items-center justify-center gap-2 rounded-[10px] bg-ink-100 px-5 text-sm font-semibold text-ink-400",
          iconOnly && "size-9 shrink-0 rounded-full p-0 sm:size-10",
          fullWidth && "w-full",
          className,
        )}
        aria-disabled="true"
      >
        <TelegramLogo size="md" />
        <span className={iconOnly ? "sr-only" : "hidden lg:inline"}>{label}</span>
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on Telegram${title ? ` with ${title}` : ""}`}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold text-white transition-colors",
        "bg-telegram hover:bg-telegram-dark active:bg-telegram-dark",
        size === "sm"
          ? "h-9 px-3.5 text-[13px] rounded-[8px] lg:px-4"
          : size === "lg"
            ? "h-12 px-4 text-[14px] rounded-[10px] sm:h-13 sm:px-6 sm:text-[15px]"
            : "h-11 px-5 text-sm rounded-[10px]",
        iconOnly && "size-9 shrink-0 rounded-full p-0 sm:size-10",
        fullWidth && "w-full",
        className,
      )}
    >
      <TelegramLogo size={size} />
      <span
        className={
          iconOnly ? "sr-only" : showLabels ? "inline" : "hidden lg:inline"
        }
      >
        {label}
      </span>
    </a>
  );
}

/** Neutral "call" CTA - deliberately not green, so WhatsApp stays unique. */
export function CallButton({
  number,
  title,
  size = "md",
  className,
  fullWidth = false,
  iconOnly = false,
  children,
  variant = "outline",
}) {
  const href = telHref(number);
  const styles =
    variant === "solid"
      ? "bg-ink-900 text-white hover:bg-ink-800 border-ink-900"
      : "bg-white text-ink-800 border-hairline hover:border-ink-300 hover:bg-ink-50";

  if (!href) {
    return (
      <span
        className={cn(
          "inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-[10px] bg-ink-100 px-5 text-sm font-semibold text-ink-400",
          // w-full would stretch the compact circle across the row.
          iconOnly && "size-9 w-9 shrink-0 rounded-full px-0 sm:size-10 sm:w-10",
          className,
        )}
        aria-disabled="true"
      >
        <Phone className="size-4" />
        {iconOnly ? <span className="sr-only">{children || "Call"}</span> : children || "Call"}
      </span>
    );
  }

  return (
    <a
      href={href}
      aria-label={`Call${title ? ` ${title}` : " this number"}`}
      className={cn(
        "inline-flex items-center justify-center gap-2 border font-semibold transition-colors",
        size === "sm"
          ? "h-9 px-3.5 text-[13px] rounded-[8px]"
          : size === "lg"
            ? "h-12 px-4 text-[14px] rounded-[10px] sm:h-13 sm:px-6 sm:text-[15px]"
            : "h-11 px-5 text-sm rounded-[10px]",
        /*
         * Icon-only is the compact form used in the listing row, where the
         * actions sit in the row's trailing corner rather than spanning it.
         * Every conflicting property is restated here on purpose: the base
         * size branch above supplies h-11 / px-5 / rounded-[10px], and
         * tailwind-merge does not treat `size-*` as overriding `h-*`, so leaving
         * them in would render a 44px-wide pill with a 40px height.
         */
        iconOnly && "size-9 shrink-0 rounded-full p-0 sm:size-10",
        styles,
        fullWidth && "w-full",
        className,
      )}
    >
      <Phone className="size-4 shrink-0" aria-hidden="true" />
      {iconOnly ? (
        <span className="sr-only">{children || "Call"}</span>
      ) : (
        children || "Call"
      )}
    </a>
  );
}

/** Prefilled WhatsApp message that references the ad. */
export function adWhatsappText(product) {
  if (!product) return "Hi, I found your profile on apsara of india.";
  return `Hi ${product.title}, I found your profile on apsara of india and would like to know more.`;
}

/** Prefilled Telegram message, matching the WhatsApp wording. */
export function adTelegramText(product) {
  return adWhatsappText(product);
}

/**
 * Contact block. WhatsApp and Call get equal width because both are primary
 * conversion actions — that was the core interaction bug in the React app,
 * where the listing card's buttons had no onClick at all. Telegram joins the
 * same row as a third equal-width button only when the advertiser supplied one.
 *
 * Returns nothing at all for an ad type that collects no contact
 * details — only Free ads. The check lives here rather than at each call site
 * because this component is used from the detail rail, the inline block and the
 * sticky mobile bar, and three call sites enforcing one rule is three chances
 * to forget it. An ad type without contact renders no buttons at all rather
 * than disabled ones — a greyed-out "Call" reads as a broken button, not as a
 * rule.
 *
 * Every caller is on the ad's own profile. Listing rows deliberately render no
 * contact actions for any type.
 */
export function ContactActions({
  product,
  className,
  size = "md",
  showLabels = false,
  stackOnMobile = false,
}) {
  if (!product) return null;
  if (!allowsContact(product.adType)) return null;

  // Telegram is the one optional contact: two columns when it is absent, three
  // when it is present. Every button still gets an equal share of the row.
  const hasTelegram = Boolean(
    product.telegram && telegramHref(product.telegram, adTelegramText(product)),
  );

  return (
    <div
      className={cn(
        "grid gap-2.5",
        stackOnMobile
          ? hasTelegram
            ? "grid-cols-1 sm:grid-cols-3"
            : "grid-cols-1 sm:grid-cols-2"
          : hasTelegram
            ? "grid-cols-3"
            : "grid-cols-2",
        className,
      )}
    >
      <WhatsAppButton
        number={product.whatsapp}
        title={product.title}
        text={adWhatsappText(product)}
        size={size}
        fullWidth
        showLabels={showLabels}
      >
        WhatsApp
      </WhatsAppButton>
      <CallButton number={product.contact} title={product.title} size={size} fullWidth>
        Call
      </CallButton>
      {hasTelegram ? (
        <TelegramButton
          number={product.telegram}
          title={product.title}
          text={adTelegramText(product)}
          size={size}
          fullWidth
          showLabels={showLabels}
        >
          Telegram
        </TelegramButton>
      ) : null}
    </div>
  );
}

/** Icon-only round variant used on dense cards. */
export function ContactIconActions({ product, className }) {
  if (!product) return null;
  const wa = whatsappHref(product.whatsapp, adWhatsappText(product));
  const tel = telHref(product.contact);
  const tg = product.telegram
    ? telegramHref(product.telegram, adTelegramText(product))
    : null;

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {wa ? (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp ${product.whatsapp}`}
          className="grid size-9 place-items-center rounded-[8px] bg-whatsapp-soft text-whatsapp-dark transition-colors hover:bg-green-100"
        >
          <WhatsAppLogo size="sm" />
        </a>
      ) : null}
      {tel ? (
        <a
          href={tel}
          aria-label={`Call ${product.contact}`}
          className="grid size-9 place-items-center rounded-[8px] bg-ink-50 text-ink-700 transition-colors hover:bg-ink-100"
        >
          <Phone className="size-4" />
        </a>
      ) : null}
      {tg ? (
        <a
          href={tg}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Telegram ${product.telegram}`}
          className="grid size-9 place-items-center rounded-[8px] bg-telegram-soft text-telegram-dark transition-colors hover:bg-sky-100"
        >
          <TelegramLogo size="sm" />
        </a>
      ) : null}
    </div>
  );
}
