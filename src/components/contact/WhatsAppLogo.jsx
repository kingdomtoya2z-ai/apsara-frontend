import { cn } from "@/lib/utils";

/**
 * WhatsApp brand mark.
 *
 * The official glyph from /public/greenw.svg is used as a CSS mask painted
 * white, which is how WhatsApp renders it on its own green surfaces. The
 * shipped /whatsapp.svg and /white.svg assets are both pure black, so they
 * disappeared against a green button; masking lets one asset serve any
 * background and stay sharp down to 14px.
 *
 * Decorative: the button's own accessible name already says "WhatsApp".
 */
export function WhatsAppLogo({ size = "md", className }) {
  const glyph = {
    xs: "size-3.5",
    sm: "size-4",
    md: "size-[18px]",
    lg: "size-5",
  }[size] || "size-[18px]";

  return (
    <span
      className={cn("wa-logo shrink-0 bg-white", glyph, className)}
      aria-hidden="true"
    />
  );
}
