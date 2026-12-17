import { cn } from "@/lib/utils";
import { pageWindow } from "@/lib/utils";

/**
 * Server-friendly pagination.
 * Renders real <a href> so crawlers can walk every listing page.
 */
export function Pagination({
  current = 1,
  total = 1,
  buildHref,
  className,
  label = "Pagination",
}) {
  if (total <= 1) return null;
  const pages = pageWindow(current, total);

  const base =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-[8px] border px-2.5 text-[13px] font-semibold transition-colors";

  return (
    <nav
      aria-label={label}
      className={cn("flex items-center justify-center gap-1.5 flex-wrap", className)}
    >
      {current > 1 ? (
        <a
          href={buildHref(current - 1)}
          rel="prev"
          className={cn(base, "border-hairline bg-white text-ink-700 hover:border-ink-300")}
        >
          ←
        </a>
      ) : (
        <span className={cn(base, "border-hairline bg-ink-50 text-ink-300")}>←</span>
      )}

      {pages.map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-ink-400 text-sm">
            …
          </span>
        ) : p === current ? (
          <span
            key={p}
            aria-current="page"
            className={cn(base, "border-brand-500 bg-brand-500 text-ink-900")}
          >
            {p}
          </span>
        ) : (
          <a
            key={p}
            href={buildHref(p)}
            className={cn(
              base,
              "border-hairline bg-white text-ink-700 hover:border-ink-300",
            )}
          >
            {p}
          </a>
        ),
      )}

      {current < total ? (
        <a
          href={buildHref(current + 1)}
          rel="next"
          className={cn(base, "border-hairline bg-white text-ink-700 hover:border-ink-300")}
        >
          →
        </a>
      ) : (
        <span className={cn(base, "border-hairline bg-ink-50 text-ink-300")}>→</span>
      )}
    </nav>
  );
}
