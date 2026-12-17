"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ImageIcon, Loader2, Save, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { useAdminBanners, useStates } from "@/components/admin/hooks";
import { Input, Field, Select } from "@/components/ui/Form";
import { EmptyState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/Modal";
import { buttonClasses } from "@/components/ui/Button";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { CATEGORIES } from "@/lib/categories";
import { formatDate } from "@/lib/utils";

/**
 * Sponsored banner manager.
 * GET    /api/v1/banner/admin/all
 * POST   /api/v1/banner/admin/upsert   multipart, image field name "image"
 * DELETE /api/v1/banner/admin/{id}
 *
 * Scope precedence on the listing pages: area > city > category.
 */
export function AdminBannersPage() {
  const { states } = useStates();
  const { banners, loading, reload } = useAdminBanners();

  const [category, setCategory] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [location, setLocation] = useState("");
  const [callNumber, setCallNumber] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!image) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const cities = useMemo(
    () =>
      (states.find((s) => s.name === state)?.cities || []).map((c) => ({
        value: c.name,
        label: c.name,
      })),
    [states, state],
  );

  const locations = useMemo(
    () =>
      (states
        .find((s) => s.name === state)
        ?.cities?.find((c) => c.name === city)?.locations || [])
        .map((l) => (typeof l === "string" ? l : l?.name))
        .filter(Boolean),
    [states, state, city],
  );

  const scopeExists = useMemo(() => {
    if (!category) return false;
    const norm = (v) => String(v || "").toLowerCase();
    return banners.some(
      (b) =>
        norm(b.category) === norm(category) &&
        norm(b.state) === norm(state) &&
        norm(b.city) === norm(city) &&
        norm(b.location) === norm(location),
    );
  }, [banners, category, state, city, location]);

  const reset = () => {
    setCategory("");
    setState("");
    setCity("");
    setLocation("");
    setCallNumber("");
    setWhatsappNumber("");
    setImage(null);
    setErrors({});
  };

  const submit = async (e) => {
    e.preventDefault();

    const next = {};
    if (!category) next.category = "Please select a category.";
    if ((state && !city) || (!state && city))
      next.city = "Select state and city together, or neither.";
    if (location && (!state || !city))
      next.location = "Select state and city before choosing an area.";
    if (!callNumber.trim()) next.callNumber = "Call number is required.";
    if (!whatsappNumber.trim())
      next.whatsappNumber = "WhatsApp number is required.";
    if (!image && !scopeExists)
      next.image = "Choose a banner image, or edit an existing record.";

    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("category", category);
      fd.append("state", state);
      fd.append("city", city);
      fd.append("location", location);
      fd.append("callNumber", callNumber.trim());
      fd.append("whatsappNumber", whatsappNumber.trim());
      if (image) fd.append("image", image);

      const data = await authFetch(API_ENDPOINTS.ADMIN_BANNER_UPSERT, {
        method: "POST",
        body: fd,
      });
      if (data?.success === false) throw new Error(data.message || "Save failed");
      toast.success("Banner saved");
      reset();
      reload();
    } catch (err) {
      toast.error(err.message || "Could not save the banner");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    try {
      const data = await authFetch(API_ENDPOINTS.ADMIN_BANNER_DELETE(deleteId), {
        method: "DELETE",
      });
      if (data?.success === false) throw new Error(data.message || "Delete failed");
      toast.success("Banner deleted");
      reload();
    } catch (err) {
      toast.error(err.message || "Could not delete the banner");
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <AdminShell
      title="Banners"
      description="Sponsored banners shown on listing pages."
      actions={
        <button
          type="button"
          onClick={reload}
          className={buttonClasses("secondary", "iconSm", "shrink-0")}
          aria-label="Refresh banners"
          title="Refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      }
    >
      <form onSubmit={submit} noValidate className="surface p-5">
        <h2 className="text-[15px] font-bold text-ink-900">Upload or update a banner</h2>
        <p className="mt-1 text-[13px] text-ink-500">
          A more specific scope wins: an area banner overrides the city banner,
          which overrides the category banner.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Category" required error={errors.category} htmlFor="bn-cat">
            <Select
              id="bn-cat"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setErrors({});
              }}
              options={CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))}
              placeholder="Choose category"
              invalid={Boolean(errors.category)}
            />
          </Field>

          <Field label="State" hint="Optional" htmlFor="bn-state">
            <Select
              id="bn-state"
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setCity("");
                setLocation("");
              }}
              options={states.map((s) => ({ value: s.name, label: s.name }))}
              placeholder="Category-wide"
            />
          </Field>

          {state ? (
            <Field
              label="City"
              required
              error={errors.city}
              htmlFor="bn-city"
            >
              <Select
                id="bn-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setLocation("");
                }}
                options={cities}
                placeholder="Choose city"
                invalid={Boolean(errors.city)}
              />
            </Field>
          ) : null}

          {state && city ? (
            <Field label="Area" hint="Optional" htmlFor="bn-location">
              <Select
                id="bn-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                options={locations.map((l) => ({ value: l, label: l }))}
                placeholder="Whole city"
                invalid={Boolean(errors.location)}
              />
            </Field>
          ) : null}

          <Field
            label="Call number"
            required
            error={errors.callNumber}
            htmlFor="bn-call"
          >
            <Input
              id="bn-call"
              value={callNumber}
              onChange={(e) => {
                setCallNumber(e.target.value);
                setErrors((p) => ({ ...p, callNumber: undefined }));
              }}
              placeholder="Number buyers can dial"
              invalid={Boolean(errors.callNumber)}
            />
          </Field>

          <Field
            label="WhatsApp number"
            required
            error={errors.whatsappNumber}
            htmlFor="bn-wa"
          >
            <Input
              id="bn-wa"
              value={whatsappNumber}
              onChange={(e) => {
                setWhatsappNumber(e.target.value);
                setErrors((p) => ({ ...p, whatsappNumber: undefined }));
              }}
              placeholder="WhatsApp number with country code"
              invalid={Boolean(errors.whatsappNumber)}
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field
            label="Banner image"
            required={!scopeExists}
            error={errors.image}
            hint={scopeExists ? "Optional — the existing image is kept." : undefined}
            htmlFor="bn-image"
          >
            <input
              id="bn-image"
              type="file"
              accept="image/*"
              onChange={(e) => {
                setImage(e.target.files?.[0] || null);
                setErrors((p) => ({ ...p, image: undefined }));
              }}
              className="w-full rounded-[8px] border border-hairline bg-white px-3 py-2 text-[13px] file:mr-3 file:rounded-[6px] file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-[12.5px] file:font-semibold file:text-brand-700"
            />
          </Field>

          {preview ? (
            /* Keep the whole creative inside the viewport on phones. The old
               `w-fit` box grew to the image's intrinsic width and got clipped;
               `w-full object-contain` shows the entire image instead. */
            <div className="mt-3 flex w-full justify-center overflow-hidden rounded-[10px] border border-hairline bg-ink-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Banner preview"
                className="max-h-48 w-full object-contain"
              />
            </div>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={saving || !category || !callNumber.trim() || !whatsappNumber.trim()}
          className={buttonClasses("primary", "lg", "mt-5 w-full sm:w-auto")}
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {saving ? "Uploading…" : "Save banner"}
        </button>
      </form>

      {/* Existing banners */}
      <div className="surface mt-5 overflow-hidden">
        <div className="border-b border-hairline bg-ink-50 px-5 py-3.5">
          <h2 className="text-[15px] font-bold text-ink-900">
            Existing banners ({banners.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-6">
            <div className="skeleton h-40 w-full" />
          </div>
        ) : banners.length ? (
          <ul className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {banners.map((b) => (
              <li
                key={b._id}
                className="overflow-hidden rounded-[10px] border border-hairline"
              >
                <div className="relative h-48 w-full bg-ink-100 sm:h-36">
                  {b.imageUrl ? (
                    <Image
                      src={b.imageUrl}
                      alt={scopeLabel(b)}
                      fill
                      sizes="320px"
                      className="object-contain"
                    />
                  ) : (
                    <span className="grid size-full place-items-center text-ink-300">
                      <ImageIcon className="size-6" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <div className="p-3.5">
                  <p className="text-[13px] font-semibold text-ink-900">
                    {scopeLabel(b)}
                  </p>
                  <p className="mt-1 text-[11.5px] text-ink-500">
                    📞 {b.callNumber || "—"} · 💬 {b.whatsappNumber || "—"}
                  </p>
                  {b.updatedAt || b.createdAt ? (
                    <p className="mt-0.5 text-[11px] text-ink-400">
                      Updated {formatDate(b.updatedAt || b.createdAt)}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setDeleteId(b._id)}
                    className={buttonClasses(
                      "ghost",
                      "sm",
                      "mt-2.5 w-full text-danger hover:bg-danger-soft",
                    )}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={ImageIcon}
              title="No banners yet"
              description="Upload a banner to promote a call number on listing pages."
              compact
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={remove}
        title="Delete this banner?"
        description="It will stop showing on the site immediately."
        confirmLabel="Delete"
      />
    </AdminShell>
  );
}

function scopeLabel(b) {
  const parts = [b.category];
  if (b.state && b.city) parts.push(`${b.city}, ${b.state}`);
  if (b.location) parts.push(b.location);
  if (!b.state && !b.city) parts.push("all cities");
  return parts.join(" • ");
}
