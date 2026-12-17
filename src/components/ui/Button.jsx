import { cn } from "@/lib/utils";

const VARIANTS = {
  primary:
    "bg-brand-500 text-ink-900 hover:bg-brand-400 active:bg-brand-600 shadow-sm",
  whatsapp:
    "bg-whatsapp text-white hover:bg-whatsapp-dark active:bg-whatsapp-dark shadow-sm",
  telegram:
    "bg-telegram text-white hover:bg-telegram-dark active:bg-telegram-dark shadow-sm",
  secondary:
    "bg-white text-ink-800 border border-hairline hover:border-ink-300 hover:bg-ink-50",
  outline:
    "border border-brand-500 text-brand-700 bg-white hover:bg-brand-50",
  ghost: "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
  danger: "bg-danger text-white hover:bg-red-600 active:bg-red-700",
  success: "bg-success text-white hover:bg-green-600 active:bg-green-700",
  dark: "bg-ink-900 text-white hover:bg-ink-800",
  whatsappGhost: "bg-whatsapp-soft text-whatsapp-dark hover:bg-green-100",
  telegramGhost: "bg-telegram-soft text-telegram-dark hover:bg-sky-100",
};

/**
 * One spacing scale for every button, so rows of mixed variants line up.
 *
 * Touch targets: `sm` and `iconSm` are used inside cards and admin tables where
 * a tighter control is fine, so the phone-critical controls use `md` and up
 * (44px+). `iconSm` was a flat 32px, below the 44px guidance, so it is 36px on
 * touch screens and 32px on pointer devices where space is scarce.
 */
const SIZES = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-[8px]",
  md: "h-11 px-5 text-sm gap-2 rounded-[10px]",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-[10px]",
  xl: "h-14 px-7 text-base gap-2.5 rounded-[12px]",
  icon: "size-11 rounded-[10px]",
  iconSm: "size-9 rounded-[8px] sm:size-8",
};

function base(variant, size, extra) {
  return cn(
    "inline-flex items-center justify-center font-semibold whitespace-nowrap",
    "transition-colors duration-150 select-none",
    "disabled:opacity-50 disabled:pointer-events-none",
    variant !== "ghost" &&
      variant !== "whatsappGhost" &&
      variant !== "telegramGhost" &&
      "shadow-sm",
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    extra,
  );
}

/** Button / <a> / <button> polymorphic link. */
export function LinkButton({
  as: As = "button",
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}) {
  const cls = base(variant, size, className);
  if (href) {
    return (
      <As
        href={href}
        className={cn(cls, "no-underline")}
        {...(rest.external
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
        {...rest}
      >
        {children}
      </As>
    );
  }
  return (
    <As className={cls} {...rest}>
      {children}
    </As>
  );
}

export { base as buttonClasses };
