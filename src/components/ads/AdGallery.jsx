"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Share2, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/site";

/**
 * Photo gallery.
 * Desktop: large editorial frame + thumbnail strip with prev/next.
 * Mobile: image-first, swipeable thumbnails, 1/N counter, share action.
 */
export function AdGallery({ images, title, className }) {
  const [index, setIndex] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const list = (images || []).filter(Boolean);
  if (!list.length) {
    return (
      <div
        className={cn(
          "media-4x5 grid place-items-center rounded-[18px] bg-ink-100 text-ink-300",
          className,
        )}
      >
        <span className="text-sm">No photos</span>
      </div>
    );
  }

  const current = list[Math.min(index, list.length - 1)];

  const go = (delta) => setIndex((i) => (i + delta + list.length) % list.length);

  const share = async () => {
    const url = window.location.href;
    const payload = {
      title: title || SITE_NAME,
      text: title || SITE_NAME,
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch {
        /* user dismissed the sheet */
      }
    }
    setShareOpen(true);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setShareOpen(false);
    }
  };

  return (
    <div className={cn("min-w-0", className)}>
      <div className="relative overflow-hidden rounded-[18px] border border-hairline bg-ink-900 shadow-[var(--shadow-card)]">
        <div className="relative aspect-[4/5] w-full sm:aspect-[4/4.4] lg:aspect-[4/4.1]">
          <Image
            src={current}
            alt={`${title || "Profile"} — photo ${index + 1} of ${list.length}`}
            fill
            priority={index === 0}
            sizes="(max-width: 1023px) 100vw, 640px"
            className="object-cover"
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink-900/45 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink-900/55 to-transparent"
            aria-hidden="true"
          />
        </div>

        {list.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-ink-900/55 text-white backdrop-blur-md transition-colors hover:bg-ink-900/80"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-ink-900/55 text-white backdrop-blur-md transition-colors hover:bg-ink-900/80"
            >
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-ink-900/65 px-3 py-1 text-[11.5px] font-semibold tracking-wide text-white backdrop-blur-md">
              {index + 1} / {list.length}
            </span>
          </>
        ) : null}

        <button
          type="button"
          onClick={share}
          aria-label="Share this profile"
          className="absolute right-3 top-3 inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-ink-900/55 px-3 text-white backdrop-blur-md transition-colors hover:bg-ink-900/80"
        >
          <Share2 className="size-4" />
          <span className="hidden text-[12px] font-semibold sm:inline">Share</span>
        </button>
      </div>

      {list.length > 1 ? (
        <ul
          className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-0.5"
          aria-label="Photo thumbnails"
        >
          {list.map((src, i) => (
            <li key={`${src}-${i}`} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "relative block size-16 overflow-hidden rounded-[12px] border-2 transition-all sm:size-[72px]",
                  i === index
                    ? "border-brand-500 ring-2 ring-brand-500/25"
                    : "border-white opacity-70 shadow-sm hover:opacity-100",
                )}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="72px"
                  className="object-cover"
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Fallback share sheet for browsers without the Web Share API. */}
      {shareOpen ? (
        <div className="fixed inset-0 z-[120] grid place-items-end bg-ink-900/60 backdrop-blur-sm sm:place-items-center">
          <div className="w-full max-w-sm rounded-t-[22px] border border-hairline bg-surface p-5 shadow-[var(--shadow-pop)] sm:rounded-[22px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-700">
                  Share
                </p>
                <h2 className="mt-1 text-[19px] font-bold text-ink-900">
                  Share profile
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close"
                className="grid size-9 place-items-center rounded-full border border-hairline text-ink-500 transition-colors hover:bg-ink-50"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
              Copy this link to share the profile.
            </p>
            <div className="mt-4 flex gap-2">
              <input
                readOnly
                value={
                  typeof window !== "undefined" ? window.location.href : ""
                }
                className="h-11 min-w-0 flex-1 rounded-[10px] border border-hairline bg-ink-50 px-3 text-[12.5px] text-ink-600"
                aria-label="Profile link"
              />
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[10px] bg-brand-500 px-4 text-[13px] font-semibold text-ink-900 transition-colors hover:bg-brand-400"
              >
                {copied ? <Check className="size-4" /> : null}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
