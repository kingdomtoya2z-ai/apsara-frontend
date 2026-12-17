import { cn } from "@/lib/utils";

/**
 * Telegram brand mark (the paper plane).
 *
 * Unlike WhatsApp's green glyph this is a normal inline SVG painted with
 * `currentColor`, so the same component works on the blue button, on the soft
 * icon chip and inside the dashboard's neutral action row.
 *
 * Decorative: the button's own accessible name already says "Telegram".
 */
export function TelegramLogo({ size = "md", className }) {
  const glyph = {
    xs: "size-3.5",
    sm: "size-4",
    md: "size-[18px]",
    lg: "size-5",
  }[size] || "size-[18px]";

  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={cn(glyph, "shrink-0", className)}
    >
      <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.15 1.2 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
    </svg>
  );
}
