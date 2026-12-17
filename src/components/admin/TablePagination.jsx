"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn, formatNumber, pageWindow } from "@/lib/utils";

/**
 * Client-side pagination for admin data tables.
 *
 * Most backend admin endpoints (/latest-users, /user-ads, /banner/admin/all)
 * return their whole collection in one response and expose no page/limit
 * parameters, so slicing happens here. That is fine for admin volumes and
 * avoids inventing a server contract the backend does not have.
 *
 * `/admin/all-ads` is the exception: it supports page/limit/status/search and
 * the Manage ads table uses that server-side instead (`useAdminAds` in
 * hooks.js), so this helper is not used for the ad catalogue.
 *
 * Page resets to 1 whenever `resetKey` changes (a new filter or search term),
 * so the user is never left looking at page 7 of results that no longer exist.
 * Pass a constant for lists that refresh on their own (the moderation queue
 * polls every 8s) - a new array identity must not throw the user back to page 1
 * mid-review.
 */
export const PAGE_SIZE = 25;

export function useTablePagination(items, pageSize = PAGE_SIZE, resetKey = "") {
  const [page, setPage] = useState(1);

  const list = useMemo(() => items || [], [items]);
  const total = list.length;
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);

  // Back to the first page on a new filter/search. Previously `resetKey` was
  // accepted and documented but never read, so filtering on page 3 left the
  // user on page 3 of a much shorter result set.
  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  // Clamp rather than reset, so a shrink (e.g. after a delete or an approval
  // leaving the queue) never strands the user on a page that no longer exists.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const visible = list.slice(start, start + pageSize);

  return {
    page: safePage,
    setPage,
    visible,
    total,
    totalPages,
    pageSize,
    start,
    rangeFrom: total ? start + 1 : 0,
    rangeTo: Math.min(start + pageSize, total),
    isEmpty: total === 0,
  };
}

/** Page controls + a "showing x–y of z" summary. */
export function TablePagination({
  page,
  totalPages,
  total,
  rangeFrom,
  rangeTo,
  onChange,
  pageSize,
  className,
  label = "rows",
}) {
  if (totalPages <= 1) {
    return total ? (
      <p
        className={cn(
          "px-4 py-3 text-[12.5px] text-ink-500",
          className,
        )}
      >
        Showing all {formatNumber(total)} {label}
      </p>
    ) : null;
  }

  const pages = pageWindow(page, totalPages);
  const btn =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-[8px] border px-2 text-[13px] font-semibold transition-colors";

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 border-t border-hairline px-4 py-3 sm:flex-row",
        className,
      )}
    >
      <p className="text-[12.5px] text-ink-500">
        Showing{" "}
        <strong className="font-semibold text-ink-800">
          {formatNumber(rangeFrom)}–{formatNumber(rangeTo)}
        </strong>{" "}
        of <strong className="font-semibold text-ink-800">{formatNumber(total)}</strong>{" "}
        {label}
        {pageSize ? (
          <span className="text-ink-400"> · {pageSize} per page</span>
        ) : null}
      </p>

      <nav
        className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto"
        aria-label={`${label} pagination`}
      >
        <button
          type="button"
          onClick={() => onChange(1)}
          disabled={page === 1}
          aria-label="First page"
          className={cn(
            btn,
            "border-hairline bg-white text-ink-700 hover:border-ink-300",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          <ChevronsLeft className="size-4" />
        </button>

        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          aria-label="Previous page"
          className={cn(
            btn,
            "border-hairline bg-white text-ink-700 hover:border-ink-300",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          <ChevronLeft className="size-4" />
        </button>

        {pages.map((p, i) =>
          p === "gap" ? (
            <span key={`gap-${i}`} className="px-1 text-ink-400" aria-hidden="true">
              …
            </span>
          ) : p === page ? (
            <span
              key={p}
              aria-current="page"
              className={cn(btn, "border-brand-500 bg-brand-500 text-ink-900")}
            >
              {p}
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-label={`Page ${p}`}
              className={cn(
                btn,
                "border-hairline bg-white text-ink-700 hover:border-ink-300",
              )}
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page === totalPages}
          aria-label="Next page"
          className={cn(
            btn,
            "border-hairline bg-white text-ink-700 hover:border-ink-300",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          <ChevronRight className="size-4" />
        </button>

        <button
          type="button"
          onClick={() => onChange(totalPages)}
          disabled={page === totalPages}
          aria-label="Last page"
          className={cn(
            btn,
            "border-hairline bg-white text-ink-700 hover:border-ink-300",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          <ChevronsRight className="size-4" />
        </button>
      </nav>
    </div>
  );
}
