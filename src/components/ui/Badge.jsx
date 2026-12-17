import { cn } from "@/lib/utils";

const TONES = {
  brand: "bg-brand-50 text-brand-800 border-brand-200",
  success: "bg-success-soft text-green-700 border-green-200",
  warning: "bg-warning-soft text-amber-700 border-amber-200",
  danger: "bg-danger-soft text-red-700 border-red-200",
  verified: "bg-verified-soft text-blue-700 border-blue-200",
  whatsapp: "bg-whatsapp-soft text-whatsapp-dark border-green-200",
  telegram: "bg-telegram-soft text-telegram-dark border-sky-200",
  neutral: "bg-ink-50 text-ink-600 border-ink-200",
  dark: "bg-ink-900 text-white border-ink-900",
  gold: "bg-brand-50 text-brand-800 border-brand-300",
  premium: "bg-rose-50 text-rose-700 border-rose-200",
};

const SIZES = {
  sm: "text-[10px] px-2 py-0.5 gap-1",
  md: "text-[11px] px-2.5 py-1 gap-1.5",
  lg: "text-xs px-3 py-1.5 gap-1.5",
};

export function Badge({
  tone = "neutral",
  size = "md",
  className,
  icon: Icon,
  children,
  ...rest
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-semibold uppercase tracking-wide whitespace-nowrap",
        TONES[tone] || TONES.neutral,
        SIZES[size] || SIZES.md,
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon className="size-3 shrink-0" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/** Ad-type chip: Free / Golden / Premium. */
export function AdTypeBadge({ adType, size = "sm" }) {
  const value = String(adType || "free").toLowerCase();
  if (value === "golden") {
    return (
      <Badge tone="gold" size={size}>
        Golden
      </Badge>
    );
  }
  if (value === "premium") {
    return (
      <Badge tone="premium" size={size}>
        Premium
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" size={size}>
      Free
    </Badge>
  );
}

/** ● Active / ● Pending / ● Rejected / ● Expired. Colour is never the only signal. */
export function StatusBadge({ status, size = "md" }) {
  const value = String(status || "pending").toLowerCase();
  if (value === "approved" || value === "active") {
    return (
      <Badge tone="success" size={size}>
        <span aria-hidden="true">●</span> Active
      </Badge>
    );
  }
  if (value === "rejected" || value === "declined" || value === "blocked") {
    return (
      <Badge tone="danger" size={size}>
        <span aria-hidden="true">●</span> Rejected
      </Badge>
    );
  }
  if (value === "expired") {
    return (
      <Badge tone="neutral" size={size}>
        <span aria-hidden="true">●</span> Expired
      </Badge>
    );
  }
  return (
    <Badge tone="warning" size={size}>
      <span aria-hidden="true">●</span> Pending
    </Badge>
  );
}

export function VerifiedBadge({ size = "md" }) {
  return (
    <Badge tone="verified" size={size} icon={null}>
      <span aria-hidden="true">✓</span> Verified
    </Badge>
  );
}
