"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Star,
  Search,
  RefreshCw,
  Check,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { useStates } from "@/components/admin/hooks";
import { Input } from "@/components/ui/Form";
import { EmptyState } from "@/components/ui/States";
import { RowsSkeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { formatNumber, cn } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Top city management.
 *
 * A city only reaches the home page if it is both flagged `isTopCity` and has
 * an image, and the backend enforces the same rule: `toggleTopCity` rejects a
 * request that sets the flag with no image, and drops the flag if the image is
 * removed. This screen mirrors that so the admin is told what is missing before
 * they submit, rather than after.
 *
 * The image is a real field on the city document, so it arrives with
 * GET /api/v1/location/states and needs no separate request.
 *
 * GET  /api/v1/location/states
 * POST /api/v1/location/admin/toggle-top-city
 *      multipart: stateId, cityId, isTopCity, image (file)
 */
export function AdminTopCities() {
  const { states, loading, reload } = useStates();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(null);
  const [uploading, setUploading] = useState(null);
  /** The city whose image dialog is open, or null. */
  const [editing, setEditing] = useState(null);
  /** Optimistic override of `city.isTopCity` keyed `stateId:cityId`. */
  const [local, setLocal] = useState({});
  /** Just-uploaded image, keyed `stateId:cityId`, so the thumb appears at once. */
  const [fresh, setFresh] = useState({});

  const rowKey = (state, city) => `${state._id}:${city._id}`;
  const imageOf = (state, city) => fresh[rowKey(state, city)] ?? city.image ?? "";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return states;
    return states
      .map((s) => ({
        ...s,
        cities: (s.cities || []).filter(
          (c) =>
            String(c.name).toLowerCase().includes(q) ||
            String(s.name).toLowerCase().includes(q),
        ),
      }))
      .filter((s) => s.cities.length);
  }, [states, query]);

  /** Cities that would actually appear on the home page: flagged AND imaged. */
  const topCount = useMemo(
    () =>
      states.reduce(
        (n, s) =>
          n +
          (s.cities || []).filter(
            (c) =>
              (local[`${s._id}:${c._id}`] ?? Boolean(c.isTopCity)) &&
              (fresh[`${s._id}:${c._id}`] ?? c.image ?? ""),
          ).length,
        0,
      ),
    [states, local, fresh],
  );

  /**
   * One call does both jobs: uploads the file and sets the flag.
   *
   * The backend writes `isTopCity` and `image` in the same save, so a city can
   * never end up flagged without a photo. Passing isTopCity:true here means
   * "promote this city, and here is its preview image" - one action, which is
   * what the admin actually means by marking a city top.
   */
  const save = async (state, city, { image, isTopCity, removeImage = false }) => {
    const key = rowKey(state, city);
    const previousTop = local[key] ?? Boolean(city.isTopCity);

    if (image) {
      if (!image.type.startsWith("image/")) {
        toast.error("Please choose an image file.");
        return;
      }
      if (image.size > MAX_IMAGE_BYTES) {
        toast.error("Image must be 5 MB or smaller.");
        return;
      }
    }

    // Optimistic: show the new state immediately, revert if the call fails.
    setLocal((l) => ({ ...l, [key]: isTopCity }));
    if (image) setFresh((f) => ({ ...f, [key]: URL.createObjectURL(image) }));
    setBusy(key);
    setUploading(key);

    try {
      const fd = new FormData();
      fd.append("stateId", state._id);
      fd.append("cityId", city._id);
      fd.append("isTopCity", String(Boolean(isTopCity)));
      if (image) fd.append("image", image);
      // The backend reads this to clear the stored image and destroy the asset.
      // It also drops the top flag, because a top city with no image is not a
      // valid state.
      if (removeImage) fd.append("image", "none");

      const data = await authFetch(API_ENDPOINTS.ADMIN_TOGGLE_TOP_CITY, {
        method: "POST",
        body: fd,
      });
      if (data?.success === false) {
        throw new Error(data.message || "Could not update the city");
      }

      // The endpoint echoes the saved city, so adopt the real Cloudinary URL
      // instead of keeping the local blob preview.
      setFresh((f) => ({
        ...f,
        [key]: data?.city?.image ?? (image ? f[key] : ""),
      }));

      toast.success(
        removeImage
          ? `Image removed. ${city.name} is no longer a top city.`
          : image && isTopCity
            ? `${city.name} is now a top city on the home page.`
            : image
              ? `Image updated for ${city.name}.`
              : `${city.name} marked as ${
                  isTopCity ? "a top city" : "a regular city"
                }.`,
      );
      reload();
    } catch (err) {
      setLocal((l) => ({ ...l, [key]: previousTop }));
      setFresh((f) => ({ ...f, [key]: city.image ?? "" }));

      /*
       * A delete against a backend that still does `Boolean(req.body.isTopCity)`
       * comes back 400 "A city image is required", because the string "false"
       * reads as true. That looks like a permissions or validation problem and
       * sends you hunting in the wrong place, so name it.
       */
      const staleBackend =
        err.status === 400 &&
        /image is required/i.test(err.message || "");

      toast.error(
        staleBackend
          ? "The server rejected this because it is running an older version that cannot read a form flag. Redeploy the backend, then try again."
          : err.message || "Could not update the city",
        { duration: staleBackend ? 12000 : 4000 },
      );
    } finally {
      setUploading(null);
      setBusy(null);
    }
  };

  return (
    <AdminShell
      title="Top cities"
      description="Upload a tile image, then mark the city as top. The image is the preview shown for that city's ads on the home page."
      actions={
        <button
          type="button"
          onClick={reload}
          className={buttonClasses("secondary", "iconSm", "shrink-0")}
          aria-label="Refresh cities"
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by state or city…"
              type="search"
              className="pl-10"
              aria-label="Search states and cities"
            />
          </div>
          <Badge tone="brand" size="lg" className="shrink-0 self-start sm:self-auto">
            <Star className="size-3" aria-hidden="true" />
            {formatNumber(topCount)} live on home
          </Badge>
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-500">
          Picking a photo marks the city as top in the same step - the image is
          the preview shown on its home page card. Use &ldquo;Remove top&rdquo;
          to take a city back off the home page. Changes appear within a few
          minutes.
        </p>
      </div>

      {loading ? (
        <div className="surface mt-4 p-4">
          <RowsSkeleton rows={8} />
        </div>
      ) : filtered.length ? (
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {filtered.map((state) => (
            <li key={state._id} className="surface overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-hairline bg-ink-50 px-4 py-3">
                <h2 className="truncate text-[14.5px] font-bold text-ink-900">
                  {state.name}
                </h2>
                <span className="shrink-0 text-[12px] text-ink-500">
                  {(state.cities || []).length} cities
                </span>
              </div>

              <ul className="max-h-96 divide-y divide-hairline overflow-y-auto">
                {(state.cities || []).map((city) => (
                  <CityRow
                    key={city._id || city.name}
                    state={state}
                    city={city}
                    isTop={
                      local[rowKey(state, city)] ?? Boolean(city.isTopCity)
                    }
                    imageUrl={imageOf(state, city)}
                    busy={busy === rowKey(state, city)}
                    uploading={uploading === rowKey(state, city)}
                    onEdit={() => setEditing({ state, city })}
                  />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4">
          <EmptyState
            icon={Star}
            title={query ? "No cities match" : "No states configured"}
            description={
              query
                ? "Try a different search term."
                : "Add states and cities from the States & cities page."
            }
          />
        </div>
      )}

      <TopCityImageDialog
        entry={editing}
        imageUrl={editing ? imageOf(editing.state, editing.city) : ""}
        isTop={
          editing
            ? (local[rowKey(editing.state, editing.city)] ??
                Boolean(editing.city.isTopCity))
            : false
        }
        busy={editing ? busy === rowKey(editing.state, editing.city) : false}
        onClose={() => setEditing(null)}
        onSave={async ({ image, removeImage }) => {
          if (!editing) return;
          await save(editing.state, editing.city, {
            image,
            isTopCity: !removeImage,
            removeImage,
          });
          setEditing(null);
        }}
      />
    </AdminShell>
  );
}

/**
 * One city: thumbnail, the upload that promotes it, and the way back off.
 *
 * There is no separate "Mark top" button. Choosing a photo is the action -
 * `onPick` uploads and marks in one call - because a city cannot be a top city
 * without an image, so a standalone toggle could only ever be half the job.
 * "Remove top" is the only other control, and it never needs a file.
 *
 * Stacks on narrow screens so the upload control keeps a full-width tap target
 * on a phone, and sits in a single row from `sm` up.
 */
function CityRow({ city, isTop, imageUrl, busy, uploading, onEdit }) {
  return (
    <li
      className={cn(
        "px-4 py-3 transition-colors",
        isTop && imageUrl ? "bg-brand-50/40" : "hover:bg-ink-50/60",
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Thumbnail, or an explicit empty slot so the gap is obvious. */}
        <div
          className={cn(
            "relative size-12 shrink-0 overflow-hidden rounded-[10px] border bg-ink-100",
            imageUrl ? "border-hairline" : "border-dashed border-ink-300",
          )}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt=""
              fill
              sizes="48px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <span className="grid h-full w-full place-items-center text-ink-400">
              <ImagePlus className="size-4" aria-hidden="true" />
            </span>
          )}
          {uploading ? (
            <span className="absolute inset-0 grid place-items-center bg-white/75">
              <Loader2 className="size-4 animate-spin text-brand-700" aria-hidden="true" />
            </span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-ink-800">
            {city.name}
          </p>
          <p className="mt-0.5 text-[11.5px] text-ink-500">
            {isTop && imageUrl
              ? "Showing on the home page"
              : imageUrl
                ? "Not on the home page yet"
                : "Upload a photo to put it on the home page"}
          </p>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={onEdit}
            disabled={busy || uploading}
            className={cn(
              "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] border px-3 text-[12.5px] font-semibold transition-colors sm:w-auto",
              imageUrl
                ? "border-hairline bg-white text-ink-600 hover:border-ink-300"
                : "border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100",
              (busy || uploading) && "pointer-events-none opacity-60",
            )}
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-3.5" aria-hidden="true" />
            )}
            {isTop ? "Edit photo" : imageUrl ? "Add photo" : "Add to home page"}
          </button>

          {/* Only rendered when the city is actually on the home page - there is
              nothing to undo otherwise, and a disabled button reads as broken. */}
          {isTop ? (
            <span className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] border border-brand-500 bg-brand-50 px-3 text-[12.5px] font-semibold text-brand-700 sm:w-auto">
              <Check className="size-3.5" aria-hidden="true" />
              Live
            </span>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/**
 * Add / update / remove the image a city is shown on the home page with.
 *
 * One dialog for all three jobs, opened from the city row. The image and the
 * top flag are written by the backend in a single save, so this form never has
 * to orchestrate "upload then flag" as two requests that could disagree.
 *
 * Removing the image also takes the city off the home page - a top city with no
 * preview is not a valid state - and the copy says so rather than letting the
 * admin be surprised by it.
 */
function TopCityImageDialog({ entry, imageUrl, isTop, busy, onClose, onSave }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const inputId = "top-city-image-input";

  // Reset whenever a different city is opened, so a leftover file from the
  // previous dialog can never be submitted against this one.
  useEffect(() => {
    setFile(null);
    setPreview("");
    setError("");
  }, [entry?.state?._id, entry?.city?._id]);

  // Object URLs are a leak if they are not revoked.
  useEffect(() => {
    if (!preview) return undefined;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const open = Boolean(entry);
  const shown = preview || imageUrl;

  const choose = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!picked.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setError("");
    setPreview(URL.createObjectURL(picked));
    setFile(picked);
  };

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (!file) {
      setError("Choose an image to continue.");
      return;
    }
    onSave({ image: file, removeImage: false });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isTop ? "Update city image" : "Add city to the home page"}
      description={
        entry
          ? `${entry.city.name}, ${entry.state.name}. This image is the preview shown on the city's home page card, and clicking the card opens all of its ads.`
          : undefined
      }
      size="md"
      footer={
        <div className="flex w-full flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
          {/* Delete sits left of the actions so it cannot be hit by accident,
              and is only offered when there is something to delete. */}
          {imageUrl ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onSave({ image: null, removeImage: true })}
              className={cn(
                "inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-danger/40 px-4 text-[13.5px] font-semibold text-red-600 transition-colors hover:bg-danger-soft sm:mr-auto",
                busy && "pointer-events-none opacity-50",
              )}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete image
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={buttonClasses("secondary", "lg", "w-full sm:flex-1")}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="top-city-image-form"
            disabled={busy}
            className={buttonClasses("primary", "lg", "w-full sm:flex-1")}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-4" aria-hidden="true" />
            )}
            {busy
              ? "Saving…"
              : isTop
                ? "Update image"
                : "Add to home page"}
          </button>
        </div>
      }
    >
      <form id="top-city-image-form" onSubmit={submit} className="space-y-4">
        {/* Preview: the stored image, or the freshly picked one. */}
        <div
          className={cn(
            "relative aspect-[16/10] w-full overflow-hidden rounded-[10px] border bg-ink-100",
            shown ? "border-hairline" : "border-dashed border-ink-300",
          )}
        >
          {shown ? (
            <Image
              src={shown}
              alt=""
              fill
              sizes="(max-width: 767px) 100vw, 480px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <span className="grid h-full w-full place-items-center text-ink-400">
              <ImagePlus className="size-7" aria-hidden="true" />
            </span>
          )}
          {busy ? (
            <span className="absolute inset-0 grid place-items-center bg-white/75">
              <Loader2 className="size-6 animate-spin text-brand-700" aria-hidden="true" />
            </span>
          ) : null}
        </div>

        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={busy}
          onChange={choose}
        />
        <label
          htmlFor={inputId}
          className={cn(
            "inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-hairline bg-white px-4 text-[13.5px] font-semibold text-ink-700 transition-colors hover:border-ink-300",
            busy && "pointer-events-none opacity-60",
          )}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          {file ? "Choose a different image" : imageUrl ? "Replace image" : "Choose image"}
        </label>

        <p className="text-[12px] text-ink-500">
          JPG, PNG or WebP, up to 5 MB. Landscape works best - the home page card
          crops to 16:10.
          {isTop && imageUrl ? (
            <>
              {" "}
              <strong className="font-semibold text-brand-700">
                Currently live on the home page.
              </strong>
            </>
          ) : null}
        </p>

        {error ? (
          <p
            role="alert"
            className="rounded-[10px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[12.5px] font-medium text-red-700"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
