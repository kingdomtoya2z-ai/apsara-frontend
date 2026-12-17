"use client";

import { cn } from "@/lib/utils";

/**
 * Tab bar.
 *
 * `underline` is the default filter/admin style. `pill` is the rounded
 * segmented style used by the member dashboard, with a dark active chip so it
 * reads clearly against the ivory workspace.
 */
export function Tabs({
  tabs,
  value,
  onChange,
  ariaLabel = "Tabs",
  variant = "underline",
  className,
}) {
  const pill = variant === "pill";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      // `overflow-x-auto` establishes a clipping context, which cut off an
      // indicator drawn at `-bottom-px`. The rail scrolls, the indicator is an
      // inset box-shadow, so it stays inside its own button and never clips.
      className={cn(
        "no-scrollbar flex overflow-x-auto",
        pill
          ? "gap-1.5 rounded-[14px] border border-hairline bg-white/80 p-1.5 shadow-[var(--shadow-card)]"
          : "gap-1 border-b border-hairline",
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "relative shrink-0 whitespace-nowrap font-semibold transition-colors",
              pill
                ? cn(
                    "rounded-[10px] px-3.5 py-2 text-[13px]",
                    active
                      ? "bg-ink-900 text-white shadow-sm"
                      : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
                  )
                : cn(
                    "px-3.5 py-2.5 text-[13.5px]",
                    active
                      ? "text-brand-700 shadow-[inset_0_-2px_0_0_var(--color-brand-500)]"
                      : "text-ink-500 hover:text-ink-900",
                  ),
            )}
          >
            {tab.label}
            {tab.count != null ? (
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-bold",
                  pill
                    ? active
                      ? "bg-brand-500 text-ink-900"
                      : "bg-ink-100 text-ink-500"
                    : active
                      ? "bg-brand-100 text-brand-700"
                      : "bg-ink-100 text-ink-500",
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
