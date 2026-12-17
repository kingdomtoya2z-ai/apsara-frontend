"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Pencil,
  Trash2,
  Plus,
  Inbox,
  CheckCircle2,
  XCircle,
  Clock,
  ImageOff,
  MessageCircle,
  Phone,
  MapPin,
  Eye,
  RefreshCw,
} from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import { adHref, withSlugs, imageUrls, parseServices } from "@/lib/slug";
import { isExpiredAd } from "@/lib/adRules";
import { EmptyState } from "@/components/ui/States";
import { StatusBadge, AdTypeBadge, Badge } from "@/components/ui/Badge";
import { RowsSkeleton } from "@/components/ui/Skeleton";
import { ConfirmDialog } from "@/components/ui/Modal";
import { buttonClasses } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import {
  whatsappHref,
  telHref,
  adWhatsappText,
  adTelegramText,
} from "@/components/contact/ContactActions";
import { TelegramLogo } from "@/components/contact/TelegramLogo";
import { telegramHref } from "@/lib/telegram";

const TABS = [
  { value: "all", label: "All" },
  { value: "approved", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
  { value: "expired", label: "Renew Ads" },
];

const TONE = {
  approved: "text-success",
  pending: "text-warning",
  rejected: "text-danger",
  expired: "text-ink-500",
};

/**
 * My Ads.
 * GET  /api/v1/product/user/my-ads
 * DEL  /api/v1/product/delete/{id}
 *
 * A flat management list (photo + status + edit/delete) rather than a grid of
 * marketing cards — the dashboard is for managing, not for browsing.
 */
export function MyAdsManager() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authFetch(API_ENDPOINTS.MY_ADS);
      const list = data?.ads || data?.products || data?.data || [];
      setAds((list || []).map(withSlugs));
    } catch (err) {
      toast.error(err.message || "Failed to fetch your ads");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const live = (a, status) => a.status === status && !isExpiredAd(a);
    return {
      all: ads.length,
      approved: ads.filter((a) => live(a, "approved")).length,
      pending: ads.filter((a) => live(a, "pending")).length,
      rejected: ads.filter((a) => live(a, "rejected")).length,
      expired: ads.filter(isExpiredAd).length,
    };
  }, [ads]);

  const visible = useMemo(() => {
    if (tab === "all") return ads;
    if (tab === "expired") return ads.filter(isExpiredAd);
    // Legacy `rejected + isExpired` records belong in Renew Ads, not Rejected.
    return ads.filter((a) => a.status === tab && !isExpiredAd(a));
  }, [ads, tab]);

  const remove = async () => {
    if (!confirmId) return;
    setDeleting(true);
    try {
      await authFetch(API_ENDPOINTS.DELETE_AD(confirmId), { method: "DELETE" });
      setAds((prev) => prev.filter((a) => a._id !== confirmId));
      toast.success("Advertisement deleted");
    } catch (err) {
      toast.error(err.message || "Could not delete that ad");
    } finally {
      setDeleting(false);
      setConfirmId(null);
    }
  };

  return (
    <div>
      {/* Counts */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <StatCard
          label="Total ads"
          value={counts.all}
          icon={Inbox}
          tone="neutral"
          className="col-span-2 sm:col-span-1"
        />
        <StatCard
          label="Active"
          value={counts.approved}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Pending"
          value={counts.pending}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Rejected"
          value={counts.rejected}
          icon={XCircle}
          tone="danger"
        />
        <StatCard
          label="Renew Ads"
          value={counts.expired}
          icon={RefreshCw}
          tone="warning"
        />
      </ul>

      {/* Tabs */}
      <div className="mt-6">
        <Tabs
          variant="pill"
          tabs={TABS.map((t) => ({
            ...t,
            count: counts[t.value],
          }))}
          value={tab}
          onChange={setTab}
          ariaLabel="Filter ads by status"
        />
      </div>

      {/* List */}
      <div className="mt-4">
        {loading ? (
          <RowsSkeleton rows={4} />
        ) : visible.length ? (
          <ul className="space-y-3.5">
            {visible.map((ad) => (
              <AdRow
                key={ad._id}
                ad={ad}
                onDelete={() => setConfirmId(ad._id)}
                onChanged={load}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Inbox}
            title={
              tab === "all"
                ? "You haven't posted any ads yet"
                : `No ${tab} ads`
            }
            description={
              tab === "all"
                ? "Post your first free ad and it will appear here once approved."
                : tab === "expired"
                  ? "Ads appear here when their listing window ends. Renew one as Golden or Premium to make it live again."
                  : "Switch to another tab to see your other ads."
            }
            action={
              tab === "all" ? (
                <Link href="/post-ad" className={buttonClasses("primary", "md")}>
                  <Plus className="size-4" aria-hidden="true" />
                  Post your first ad
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setTab("all")}
                  className={buttonClasses("secondary", "md")}
                >
                  Show all ads
                </button>
              )
            }
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmId)}
        onClose={() => setConfirmId(null)}
        onConfirm={remove}
        title="Delete this ad?"
        description="This action cannot be undone."
        confirmLabel={deleting ? "Deleting…" : "Delete"}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function AdRow({ ad, onDelete }) {
  const cover = imageUrls(ad)[0];
  const expired = isExpiredAd(ad);
  const status = expired ? "expired" : ad.status || "pending";
  const services = parseServices(ad.services);
  const wa = whatsappHref(ad.whatsapp, adWhatsappText(ad));
  const tel = telHref(ad.contact);
  const tg = ad.telegram ? telegramHref(ad.telegram, adTelegramText(ad)) : null;

  return (
    <li className="surface relative overflow-hidden rounded-[18px] p-3.5 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
        {/* Photo - full-width banner on phones, portrait thumb from `sm` up. */}
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[14px] border border-hairline bg-ink-100 sm:aspect-auto sm:h-36 sm:w-28">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={ad.title || "Ad photo"}
              className="size-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="grid size-full place-items-center bg-ink-50 text-ink-300">
              <ImageOff className="size-6" aria-hidden="true" />
            </span>
          )}
          {expired ? (
            <span className="absolute left-2 top-2 rounded-full bg-ink-900/80 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              Expired
            </span>
          ) : null}
        </div>

        {/* Body */}
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-bold leading-snug text-ink-900 sm:text-[17px]">
            {ad.title}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={status} size="sm" />
            <AdTypeBadge adType={ad.adType} />
            {ad.category ? (
              <Badge tone="neutral" size="sm">
                {ad.category}
              </Badge>
            ) : null}
          </div>

          <dl className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-ink-500">
            <div className="flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              <span>
                {[ad.location, ad.city, ad.state].filter(Boolean).join(", ")}
              </span>
            </div>
            {ad.age ? <span>{ad.age} yrs</span> : null}
            {ad.gender ? <span className="capitalize">{ad.gender}</span> : null}
            <span>{formatDate(ad.createdAt)}</span>
          </dl>

          {services.length ? (
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {services.slice(0, 4).map((s) => (
                <li key={s}>
                  <Badge tone="neutral" size="sm">
                    {s}
                  </Badge>
                </li>
              ))}
              {services.length > 4 ? (
                <li>
                  <Badge tone="neutral" size="sm">
                    +{services.length - 4}
                  </Badge>
                </li>
              ) : null}
            </ul>
          ) : null}

          {status === "rejected" && ad.rejectReason ? (
            <p className="mt-3 rounded-[10px] border border-red-200 bg-danger-soft px-3 py-2 text-[12.5px] text-red-700">
              <strong>Rejection reason:</strong> {ad.rejectReason}
            </p>
          ) : null}

          <p
            className={cn(
              "mt-3 flex items-start gap-1.5 text-[12.5px] font-medium",
              TONE[status] || "text-ink-500",
            )}
          >
            {status === "approved" ? (
              <>
                <CheckCircle2 className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                Your ad is live on the website
              </>
            ) : status === "expired" ? (
              <>
                <RefreshCw className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                This ad has expired. Renew it as Golden or Premium to make it
                live again.
              </>
            ) : status === "rejected" ? (
              <>
                <XCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                This ad was rejected. You can edit and resubmit.
              </>
            ) : (
              <>
                <Clock className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                Waiting for admin approval…
              </>
            )}
          </p>
        </div>
      </div>

      {/* Actions footer */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-3.5">
        {status === "expired" ? (
          <Link
            href={`/post-ad?renew=${ad._id}`}
            className={buttonClasses("primary", "sm")}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Renew ad
          </Link>
        ) : (
          <Link
            href={`/post-ad?edit=${ad._id}`}
            className={buttonClasses("secondary", "sm")}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            {status === "rejected" ? "Edit & resubmit" : "Edit"}
          </Link>
        )}

        <button
          type="button"
          onClick={onDelete}
          className={buttonClasses("ghost", "sm", "text-danger hover:bg-danger-soft")}
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          Delete
        </button>

        {status === "approved" || status === "expired" ? (
          <div className="ml-auto flex items-center gap-1.5">
            {status === "approved" && wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ${ad.whatsapp} about ${ad.title}`}
                className="inline-flex size-9 items-center justify-center rounded-[10px] border border-green-200 bg-whatsapp-soft text-whatsapp-dark transition-colors hover:bg-green-100"
              >
                <MessageCircle className="size-4" />
              </a>
            ) : null}
            {status === "approved" && tel ? (
              <a
                href={tel}
                aria-label={`Call ${ad.contact}`}
                className="inline-flex size-9 items-center justify-center rounded-[10px] border border-hairline bg-ink-50 text-ink-700 transition-colors hover:bg-ink-100"
              >
                <Phone className="size-4" />
              </a>
            ) : null}
            {status === "approved" && tg ? (
              <a
                href={tg}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Telegram ${ad.telegram} about ${ad.title}`}
                className="inline-flex size-9 items-center justify-center rounded-[10px] border border-sky-200 bg-telegram-soft text-telegram-dark transition-colors hover:bg-sky-100"
              >
                <TelegramLogo size="sm" />
              </a>
            ) : null}
            <Link
              href={adHref(ad)}
              className="inline-flex size-9 items-center justify-center rounded-[10px] border border-hairline bg-ink-50 text-ink-700 transition-colors hover:bg-ink-100"
              aria-label="View the live page for this ad"
            >
              <Eye className="size-4" />
            </Link>
          </div>
        ) : null}
      </div>
    </li>
  );
}

export function StatCard({ label, value, icon: Icon, tone = "neutral", className }) {
  const tones = {
    neutral: "border-ink-200/70 bg-ink-50 text-ink-600",
    success: "border-success/20 bg-success-soft text-success",
    warning: "border-warning/20 bg-warning-soft text-warning",
    danger: "border-danger/20 bg-danger-soft text-danger",
    brand: "border-brand-200 bg-brand-50 text-brand-700",
  };
  return (
    <li
      className={cn(
        "surface relative overflow-hidden rounded-[18px] p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-[10px] border",
            tones[tone],
          )}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
        <span className="font-display text-[28px] font-bold leading-none text-ink-900 sm:text-[30px]">
          {formatNumber(value)}
        </span>
      </div>
      <p className="mt-2.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-ink-500">
        {label}
      </p>
    </li>
  );
}
