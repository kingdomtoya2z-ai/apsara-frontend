"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X, Plus, ImageIcon, Star } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Photo uploader.
 *
 * Shows: how many slots are used, which is primary, how to remove, and the
 * remaining count. Previews are object URLs and are revoked on change/unmount
 * so a long editing session does not leak memory.
 */
export function PhotoUploader({
  files,
  existing = [],
  max = 4,
  onChange,
  onRemoveExisting,
  label = "Photos",
  hint,
  error,
}) {
  const inputRef = useRef(null);
  const [previews, setPreviews] = useState([]);

  // Revoke previous object URLs whenever the selection changes.
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  const used = files.length + existing.length;
  const remaining = Math.max(max - used, 0);

  const add = useCallback(
    (list) => {
      const room = max - used;
      if (room <= 0) return;
      const next = [...files, ...Array.from(list).slice(0, room)];
      onChange(next);
    },
    [files, used, max, onChange],
  );

  const removeNew = (index) => onChange(files.filter((_, i) => i !== index));

  const slotLabels = ["Main image", "Second image", "Third image", "Fourth image"];

  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink-700">{label}</p>
      {hint ? <p className="mb-2.5 text-[12px] text-ink-400">{hint}</p> : null}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Saved images (edit mode) */}
        {existing.map((img, i) => (
          <li key={`existing-${img?.public_id || i}`} className="relative">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[10px] border border-hairline bg-ink-100">
              <Image
                src={img.url}
                alt={slotLabels[i] || `Photo ${i + 1}`}
                fill
                sizes="160px"
                className="object-cover"
                loading="lazy"
              />
            </div>
            <span className="mt-1 block truncate text-center text-[10.5px] font-semibold text-ink-500">
              {i === 0 ? "Main (saved)" : `${i + 1} (saved)`}
            </span>
            {i === 0 ? (
              <span
                className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-brand-500 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-ink-900"
                aria-label="Primary photo"
              >
                <Star className="size-2.5" aria-hidden="true" />
                Main
              </span>
            ) : null}
            {onRemoveExisting ? (
              <button
                type="button"
                onClick={() => onRemoveExisting(img?.public_id, i)}
                aria-label={`Remove saved photo ${i + 1}`}
                className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-ink-900 text-white shadow-md transition-colors hover:bg-danger"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </li>
        ))}

        {/* Newly picked files */}
        {previews.map((url, i) => {
          const index = existing.length + i;
          return (
            <li key={url} className="relative">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[10px] border-2 border-brand-400 bg-ink-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={slotLabels[index] || `Photo ${index + 1}`}
                  className="size-full object-cover"
                />
              </div>
              <span className="mt-1 block truncate text-center text-[10.5px] font-semibold text-brand-700">
                {index === 0 ? "Main (new)" : `${index + 1} (new)`}
              </span>
              {index === 0 ? (
                <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-brand-500 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-ink-900">
                  <Star className="size-2.5" aria-hidden="true" />
                  Main
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => removeNew(i)}
                aria-label={`Remove photo ${index + 1}`}
                className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-ink-900 text-white shadow-md transition-colors hover:bg-danger"
              >
                <X className="size-3.5" />
              </button>
            </li>
          );
        })}

        {/* Add slot */}
        {remaining > 0 ? (
          <li>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={cn(
                "flex aspect-[4/5] w-full flex-col items-center justify-center gap-1.5",
                "rounded-[10px] border-2 border-dashed border-ink-300 bg-ink-50 p-2",
                "text-center transition-colors hover:border-brand-400 hover:bg-brand-50",
              )}
            >
              <span className="grid size-9 place-items-center rounded-full bg-white text-brand-500 shadow-sm">
                <Plus className="size-5" aria-hidden="true" />
              </span>
              <span className="text-[11.5px] font-semibold text-ink-700">
                Add photo
              </span>
              <span className="text-[10.5px] text-ink-400">
                {remaining} left
              </span>
            </button>
          </li>
        ) : null}
      </ul>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-label={`Upload ${label.toLowerCase()}`}
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />

      {error ? (
        <p role="alert" className="mt-1.5 text-[12px] font-medium text-danger">
          ⚠ {error}
        </p>
      ) : null}
    </div>
  );
}

/** Compact single-file uploader used by the profile picture editor. */
export function SingleImageUploader({ file, existingUrl, onChange, label = "Picture" }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const src = preview || existingUrl || "";

  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold text-ink-700">{label}</p>
      <div className="flex items-center gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-2 border-hairline bg-ink-100">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center text-ink-300">
              <ImageIcon className="size-6" aria-hidden="true" />
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-9 items-center justify-center rounded-[8px] border border-hairline px-4 text-[13px] font-semibold text-ink-700 transition-colors hover:bg-ink-50"
          >
            {src ? "Change picture" : "Upload picture"}
          </button>
          {src ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex h-9 items-center justify-center rounded-[8px] px-4 text-[13px] font-semibold text-danger transition-colors hover:bg-danger-soft"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={label}
        onChange={(e) => {
          onChange(e.target.files?.[0] || null);
          e.target.value = "";
        }}
      />
    </div>
  );
}
