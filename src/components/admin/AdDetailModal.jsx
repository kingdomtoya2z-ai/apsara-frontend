"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { X, ImageOff, Pencil } from "lucide-react";
import { imageUrls, parseServices, slugify } from "@/lib/slug";
import { StatusBadge, AdTypeBadge, Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { AdForm } from "@/components/forms/AdForm";
import { isExpiredAd } from "@/lib/adRules";

/**
 * Full ad view used from every admin surface, with an inline edit mode.
 *
 * The edit form is the same `AdForm` the owner uses, in `adminMode`: it calls
 * PUT /admin/update/{id}, so the admin can change images, title and details
 * without changing the ad's status or expiry.
 */
export function AdDetailModal({
  ad,
  open,
  onClose,
  onUpdated,
  initialEditing = false,
}) {
  const [zoom, setZoom] = useState(null);
  const [editing, setEditing] = useState(false);

  // Callers can open the modal directly in edit mode (the ads search results
  // have an Edit button). Reopening the same ad in view mode resets.
  useEffect(() => {
    setEditing(Boolean(initialEditing));
    setZoom(null);
  }, [ad?._id, open, initialEditing]);

  if (!open || !ad) return null;

  const images = imageUrls(ad);
  const services = parseServices(ad.services);

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 h-full w-full bg-ink-900/60"
        tabIndex={-1}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ad.title}
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-[18px] bg-white sm:rounded-[18px]"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-hairline bg-white px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold text-ink-900">{ad.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <StatusBadge
                status={isExpiredAd(ad) ? "expired" : ad.status}
                size="sm"
              />
              <AdTypeBadge adType={ad.adType} />
              {ad.category ? (
                <Badge tone="neutral" size="sm">
                  {ad.category}
                </Badge>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {!editing ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className={buttonClasses("secondary", "sm")}
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                Edit
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-8 shrink-0 place-items-center rounded-[8px] text-ink-500 transition-colors hover:bg-ink-100"
            >
              <X className="size-4.5" />
            </button>
          </div>
        </div>

        {editing ? (
          <div className="px-5 py-5">
            <AdForm
              editingAd={ad}
              adminMode
              onSaved={(data) => {
                onUpdated?.(data);
                setEditing(false);
                onClose?.();
              }}
            />
          </div>
        ) : (
        <div className="space-y-5 px-5 py-5">
          {images.length ? (
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {images.map((src, i) => (
                <li key={src}>
                  <button
                    type="button"
                    onClick={() => setZoom(src)}
                    className="relative block aspect-[4/5] w-full overflow-hidden rounded-[8px] border border-hairline bg-ink-100"
                  >
                    <Image
                      src={src}
                      alt={`Photo ${i + 1}`}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-[13px] text-ink-400">
              <ImageOff className="size-4" aria-hidden="true" />
              No photos uploaded
            </p>
          )}

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label="Age" value={ad.age ? `${ad.age}` : "—"} />
            <Tile label="Gender" value={ad.gender || "—"} />
            <Tile label="City" value={ad.city || "—"} />
            <Tile label="State" value={ad.state || "—"} />
            <Tile label="Area" value={ad.location || "—"} />
            <Tile label="WhatsApp" value={ad.whatsapp || "—"} />
            <Tile label="Contact" value={ad.contact || "—"} />
            <Tile label="Telegram" value={ad.telegram || "—"} />
            <Tile label="Ad type" value={adTypeLabel(ad.adType)} />
          </dl>

          {services.length ? (
            <div>
              <h3 className="mb-2 text-[13px] font-bold text-ink-900">Services</h3>
              <ul className="flex flex-wrap gap-1.5">
                {services.map((s) => (
                  <li key={s}>
                    <Badge tone="neutral" size="sm">
                      {s}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div>
            <h3 className="mb-1.5 text-[13px] font-bold text-ink-900">
              Description
            </h3>
            <p className="whitespace-pre-line text-[13.5px] leading-[1.75] text-ink-600">
              {ad.about || "—"}
            </p>
          </div>

          {ad.rejectReason ? (
            <p className="rounded-[10px] border border-red-200 bg-danger-soft px-4 py-3 text-[13px] text-red-700">
              <strong>Rejection reason:</strong> {ad.rejectReason}
            </p>
          ) : null}

          <p className="break-anywhere text-[12px] text-ink-400">
            Public URL:{" "}
            <span className="font-mono">
              {`/${slugify(ad.category || "call-girls")}/${slugify(ad.city)}${
                ad.location ? `/${slugify(ad.location)}` : ""
              }/details/${ad.slug || ad._id}`}
            </span>
          </p>
        </div>
        )}
      </div>

      {zoom ? (
        <button
          type="button"
          onClick={() => setZoom(null)}
          aria-label="Close image"
          className="fixed inset-0 z-[110] grid place-items-center bg-ink-900/90 p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoom}
            alt=""
            className="max-h-full max-w-full rounded-[10px] object-contain"
          />
        </button>
      ) : null}
    </div>
  );
}

function adTypeLabel(v) {
  const s = String(v || "free").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function Tile({ label, value }) {
  return (
    <div className="rounded-[8px] border border-hairline bg-ink-50 px-3 py-2.5">
      <dt className="text-[10.5px] font-bold uppercase tracking-wide text-ink-400">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-[13.5px] font-semibold text-ink-900">
        {value}
      </dd>
    </div>
  );
}
