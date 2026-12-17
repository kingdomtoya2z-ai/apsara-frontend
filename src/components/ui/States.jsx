import { cn } from "@/lib/utils";

/** Illustration-free empty state: icon, title, one line, optional action. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}) {
  return (
    <div
      className={cn(
        "surface flex flex-col items-center justify-center text-center",
        compact ? "px-5 py-8" : "px-6 py-14",
        className,
      )}
    >
      {Icon ? (
        <span
          className={cn(
            "mb-4 grid place-items-center rounded-full bg-brand-50 text-brand-500",
            compact ? "size-11" : "size-14",
          )}
          aria-hidden="true"
        >
          <Icon className={compact ? "size-5" : "size-6"} />
        </span>
      ) : null}
      <h3
        className={cn(
          "font-bold text-ink-900",
          compact ? "text-[15px]" : "text-lg",
        )}
      >
        {title}
      </h3>
      {description ? (
        <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-ink-500">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Friendly failure state. Never leaks a raw axios/500 message. */
export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this content. Please try again.",
  onRetry,
  className,
}) {
  return (
    <div
      className={cn(
        "surface flex flex-col items-center justify-center px-6 py-14 text-center",
        className,
      )}
      role="alert"
    >
      <span
        className="mb-4 grid size-14 place-items-center rounded-full bg-danger-soft text-danger"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 9v4M12 17h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        </svg>
      </span>
      <h3 className="text-lg font-bold text-ink-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-ink-500">
        {description}
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center justify-center rounded-[10px] bg-brand-500 px-5 text-sm font-semibold text-ink-900 transition-colors hover:bg-brand-400"
        >
          Try Again
        </button>
      ) : null}
    </div>
  );
}
