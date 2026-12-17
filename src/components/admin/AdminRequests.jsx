"use client";

import { useState } from "react";
import Image from "next/image";
import { ClipboardCheck, ImageOff, RefreshCw, Eye } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { usePendingAds } from "@/components/admin/hooks";
import { ApprovalActions } from "@/components/admin/ApprovalActions";
import { AdDetailModal } from "@/components/admin/AdDetailModal";
import { EmptyState } from "@/components/ui/States";
import { RowsSkeleton } from "@/components/ui/Skeleton";
import { AdTypeBadge, Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import {
  PAGE_SIZE,
  useTablePagination,
  TablePagination,
} from "@/components/admin/TablePagination";
import { formatNumber, formatDate } from "@/lib/utils";
import { imageUrls } from "@/lib/slug";

/**
 * Ad moderation queue.
 * GET  /api/v1/product/admin/all-ads?status=pending
 * PUT  /api/v1/product/admin/approve/{id}
 * PUT  /api/v1/product/admin/reject/{id}
 */
export function AdminRequests() {
  const { ads, loading, reload } = usePendingAds();
  const [detail, setDetail] = useState(null);

  /**
   * Paged client-side: GET /admin/all-ads returns the whole collection and has
   * no page/limit, so the slice happens here.
   *
   * `resetKey` is deliberately the constant "". This queue re-polls every 8s and
   * hands us a brand new array each time; a reset keyed on that would throw the
   * admin back to page 1 every 8 seconds, mid-review. Page only moves when the
   * list genuinely shrinks - approving an ad on the last page steps back one
   * page instead of stranding them on an empty one.
   */
  const paged = useTablePagination(ads, PAGE_SIZE, "");

  return (
    <AdminShell
      title="Ad requests"
      description="Review and approve or reject submitted ads."
      actions={
        <button
          type="button"
          onClick={() => reload()}
          className={buttonClasses("secondary", "iconSm", "shrink-0")}
          aria-label="Refresh queue"
          title="Refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      }
    >
      <div className="surface mb-5 flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <p className="text-[14px] text-ink-600">
          <strong className="text-ink-900">{formatNumber(paged.total)}</strong>{" "}
          ad{paged.total === 1 ? "" : "s"} waiting for review
        </p>
        <Badge tone="warning" size="md">
          <span aria-hidden="true">●</span> Auto-refreshes every 8s
        </Badge>
      </div>

      {loading ? (
        <RowsSkeleton rows={4} />
      ) : paged.total ? (
        <>
          <ul className="space-y-3">
            {paged.visible.map((ad) => (
              <RequestCard
                key={ad._id}
                ad={ad}
                onView={() => setDetail(ad)}
                onDone={reload}
              />
            ))}
          </ul>

          {/* Sits outside the <ul> so the card stack keeps its own spacing. */}
          <div className="surface mt-5 overflow-hidden">
            <TablePagination
              page={paged.page}
              totalPages={paged.totalPages}
              total={paged.total}
              rangeFrom={paged.rangeFrom}
              rangeTo={paged.rangeTo}
              pageSize={paged.pageSize}
              onChange={paged.setPage}
              label="requests"
            />
          </div>
        </>
      ) : (
        <EmptyState
          icon={ClipboardCheck}
          title="No pending requests"
          description="Every submitted ad has been reviewed. New submissions will appear here automatically."
        />
      )}

      <AdDetailModal
        ad={detail}
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        onUpdated={reload}
      />
    </AdminShell>
  );
}

function RequestCard({ ad, onView, onDone }) {
  const cover = imageUrls(ad)[0];
  const poster = ad.userId;

  return (
    <li className="surface p-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex gap-3 sm:shrink-0">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-[10px] border border-hairline bg-ink-100 sm:size-28">
            {cover ? (
              <Image
                src={cover}
                alt={ad.title || "Ad photo"}
                fill
                sizes="112px"
                className="object-cover"
                loading="lazy"
              />
            ) : (
              <span className="grid size-full place-items-center text-ink-300">
                <ImageOff className="size-5" aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 sm:hidden">
            <h2 className="text-[14.5px] font-bold leading-snug text-ink-900">
              {ad.title}
            </h2>
            <p className="mt-1 text-[12px] text-ink-500">
              {[ad.age && `${ad.age} yrs`, ad.city, ad.state]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="hidden sm:block">
            <h2 className="text-[15.5px] font-bold leading-snug text-ink-900">
              {ad.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <AdTypeBadge adType={ad.adType} />
              {ad.category ? (
                <Badge tone="neutral" size="sm">
                  {ad.category}
                </Badge>
              ) : null}
              {ad.gender ? (
                <Badge tone="neutral" size="sm">
                  <span className="capitalize">{ad.gender}</span>
                </Badge>
              ) : null}
            </div>
          </div>

          <dl className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-500">
            <div>
              <dt className="inline">Posted by: </dt>
              <dd className="inline font-semibold text-ink-700">
                {poster
                  ? `${poster.firstName || ""} ${poster.lastName || ""}`.trim() ||
                    "Unknown"
                  : "Unknown"}
              </dd>
            </div>
            {poster?.email ? (
              <div className="break-anywhere">
                <dt className="inline">Email: </dt>
                <dd className="inline">{poster.email}</dd>
              </div>
            ) : null}
            <div>{formatDate(ad.createdAt)}</div>
          </dl>

          {ad.about ? (
            <p className="mt-2.5 line-clamp-2x text-[13px] leading-relaxed text-ink-500">
              {ad.about}
            </p>
          ) : null}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <ApprovalActions ad={ad} onDone={onDone} />
            <button
              type="button"
              onClick={onView}
              className={buttonClasses("ghost", "sm")}
            >
              <Eye className="size-3.5" aria-hidden="true" />
              Full details
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}
