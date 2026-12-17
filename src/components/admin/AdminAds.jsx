"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { RefreshCw, Search, Megaphone, Eye, Trash2, ImageOff } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  useAdminAds,
  useAdminAdCounts,
  useDebouncedValue,
} from "@/components/admin/hooks";
import { ApprovalActions } from "@/components/admin/ApprovalActions";
import { AdDetailModal } from "@/components/admin/AdDetailModal";
import { EmptyState } from "@/components/ui/States";
import { TableSkeleton } from "@/components/ui/Skeleton";
import {
  PAGE_SIZE,
  TablePagination,
} from "@/components/admin/TablePagination";
import { StatusBadge, AdTypeBadge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Form";
import { Tabs } from "@/components/ui/Tabs";
import { buttonClasses } from "@/components/ui/Button";
import { normalizeStatus } from "@/lib/slug";
import { isExpiredAd } from "@/lib/adRules";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { formatDate, formatNumber, cn } from "@/lib/utils";
import { imageUrls, slugify } from "@/lib/slug";

const TABS = [
  { value: "all", label: "All" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
  { value: "expired", label: "Expired" },
];

/**
 * Manage every ad.
 * GET    /api/v1/product/admin/all-ads?page=&limit=&status=&search=
 * PUT    /api/v1/product/admin/approve/{id} | /reject/{id}
 * DELETE /api/v1/product/delete/{id}
 *
 * Table layout (not consumer cards) — this is a data surface.
 *
 * The table is paginated by the backend. Fetching the whole catalogue (with
 * each owner populated) on every visit was the main source of latency here.
 */
export function AdminAds() {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Search runs on the backend, so wait for typing to settle before asking.
  const search = useDebouncedValue(query.trim(), 350);

  const { ads, total, loading, error, reload } = useAdminAds({
    status: tab,
    search,
    page,
    pageSize: PAGE_SIZE,
  });
  const {
    counts,
    loading: countsLoading,
    reload: reloadCounts,
  } = useAdminAdCounts();

  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  // Deleting the last row of the last page leaves `page` past the end.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const reloadAll = () => {
    reload();
    reloadCounts();
  };

  const rangeFrom = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const rangeTo = Math.min(page * PAGE_SIZE, total);

  const remove = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await authFetch(API_ENDPOINTS.DELETE_AD(deleteId), { method: "DELETE" });
      toast.success("Ad deleted");
      reloadAll();
    } catch (err) {
      toast.error(err.message || "Could not delete that ad");
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  return (
    <AdminShell
      title="Manage ads"
      description="Every ad on the platform, in one table."
      actions={
        <button
          type="button"
          onClick={reloadAll}
          className={buttonClasses("secondary", "iconSm", "shrink-0")}
          aria-label="Refresh ads"
          title="Refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      }
    >
      <div className="surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                // A new search term always starts at the first page. Resetting
                // here (rather than in an effect on the debounced value) keeps
                // the table from briefly showing an empty out-of-range page.
                setPage(1);
              }}
              placeholder="Search by title, city, state or category…"
              type="search"
              className="pl-10"
              aria-label="Search ads"
            />
          </div>
          <p className="shrink-0 text-[13px] text-ink-500">
            {search
              ? `${formatNumber(total)} matching`
              : `${formatNumber(total)} ads`}
          </p>
        </div>

        <div className="mt-3">
          <Tabs
            tabs={TABS.map((t) => ({
              ...t,
              label: countsLoading
                ? t.label
                : `${t.label} (${formatNumber(counts[t.value])})`,
            }))}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPage(1);
            }}
            ariaLabel="Filter ads by status"
          />
        </div>
      </div>

      <div className="surface mt-4 overflow-hidden">
        {loading && !ads.length ? (
          <div className="p-4">
            <TableSkeleton rows={8} cols={6} />
          </div>
        ) : ads.length ? (
          <div
            className={cn(
              "overflow-x-auto transition-opacity",
              loading && "opacity-60",
            )}
            aria-busy={loading}
          >
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline bg-ink-50">
                  <Th className="w-14">Photo</Th>
                  <Th>Title</Th>
                  <Th>User</Th>
                  <Th>Location</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {ads.map((ad) => (
                  <AdTableRow
                    key={ad._id}
                    ad={ad}
                    onView={() => setDetail(ad)}
                    onDelete={() => setDeleteId(ad._id)}
                    onDone={reloadAll}
                  />
                ))}
              </tbody>
            </table>
            <TablePagination
              page={page}
              totalPages={totalPages}
              total={total}
              rangeFrom={rangeFrom}
              rangeTo={rangeTo}
              pageSize={PAGE_SIZE}
              onChange={setPage}
              label="ads"
            />
          </div>
        ) : (
          <div className="p-4">
            <EmptyState
              icon={Megaphone}
              title={error ? "Could not load ads" : "No ads match"}
              description={
                error
                  ? error
                  : search
                    ? "Try a different search term or status filter."
                    : "There are no ads in this state yet."
              }
              compact
            />
          </div>
        )}
      </div>

      <AdDetailModal
        ad={detail}
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        onUpdated={reloadAll}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={remove}
        title="Delete this ad?"
        description="The ad and its photos will be removed permanently."
        confirmLabel={deleting ? "Deleting…" : "Delete"}
      />
    </AdminShell>
  );
}

function AdTableRow({ ad, onView, onDelete, onDone }) {
  const cover = imageUrls(ad)[0];
  const href = `/${slugify(ad.category || "call-girls")}/${slugify(ad.city)}${
    ad.location ? `/${slugify(ad.location)}` : ""
  }/details/${ad.slug || ad._id}`;

  return (
    <tr className="align-middle transition-colors hover:bg-ink-50">
      <Td>
        <div className="relative size-11 overflow-hidden rounded-[8px] border border-hairline bg-ink-100">
          {cover ? (
            <Image
              src={cover}
              alt=""
              fill
              sizes="44px"
              className="object-cover"
              loading="lazy"
            />
          ) : (
            <span className="grid size-full place-items-center text-ink-300">
              <ImageOff className="size-4" aria-hidden="true" />
            </span>
          )}
        </div>
      </Td>

      <Td>
        <p className="max-w-[260px] truncate text-[13.5px] font-semibold text-ink-900">
          {ad.title}
        </p>
        <p className="mt-0.5 text-[11.5px] text-ink-400">
          {ad.age ? `${ad.age} yrs` : "—"} · {formatDate(ad.createdAt)}
        </p>
      </Td>

      <Td>
        <p className="text-[13px] text-ink-700">
          {ad.userId
            ? `${ad.userId.firstName || ""} ${ad.userId.lastName || ""}`.trim() ||
              "—"
            : "—"}
        </p>
        {ad.userId?.email ? (
          <p className="max-w-[180px] truncate text-[11.5px] text-ink-400">
            {ad.userId.email}
          </p>
        ) : null}
      </Td>

      <Td>
        <p className="text-[13px] text-ink-700">{ad.city || "—"}</p>
        <p className="text-[11.5px] text-ink-400">
          {[ad.state, ad.location].filter(Boolean).join(" · ") || "—"}
        </p>
      </Td>

      <Td>
        <div className="flex flex-col items-start gap-1.5">
          <StatusBadge
            status={isExpiredAd(ad) ? "expired" : ad.status}
            size="sm"
          />
          <AdTypeBadge adType={ad.adType} />
        </div>
      </Td>

      <Td className="text-right">
        <div className="flex items-center justify-end gap-1.5">
          {/* Live and expired ads both have a public page. A pending or
              rejected ad is absent from the public product index, so its URL
              404s - offering the link here just sends an admin to a dead page.
              Mirrors the same gate in MyAdsManager. */}
          {normalizeStatus(ad.status) === "approved" || isExpiredAd(ad) ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View the live page for ${ad.title}`}
              className={buttonClasses("ghost", "iconSm")}
              title="View live page"
            >
              <Eye className="size-4" />
            </a>
          ) : null}
          <button
            type="button"
            onClick={onView}
            aria-label={`View details for ${ad.title}`}
            className={buttonClasses("secondary", "iconSm")}
            title="View details"
          >
            <Megaphone className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${ad.title}`}
            className={cn(buttonClasses("ghost", "iconSm", "text-danger hover:bg-danger-soft"))}
            title="Delete ad"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
        <div className="mt-2 flex justify-end">
          <ApprovalActions ad={ad} onDone={onDone} layout="stack" />
        </div>
      </Td>
    </tr>
  );
}

function Th({ children, className }) {
  return (
    <th
      scope="col"
      className={cn(
        "px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-500",
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, className }) {
  return <td className={cn("px-4 py-3", className)}>{children}</td>;
}
