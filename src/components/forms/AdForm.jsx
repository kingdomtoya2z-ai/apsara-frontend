"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Crown, Sparkles, CheckCircle2, Send } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { AD_TYPES, GENDERS, SERVICES_LIST, AD_TYPE_COSTS } from "@/lib/site";
import { PUBLIC_CATEGORIES, getCategory } from "@/lib/categories";
import { authFetch } from "@/context/AuthContext";
import { fetchStatesClient } from "@/lib/statesClient";
import { isValidTelegram } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import { Field, Input, Select, Textarea, Checkbox, Chip } from "@/components/ui/Form";
import { FormSection, CharCount } from "@/components/forms/FormSection";
import { PhotoUploader } from "@/components/forms/PhotoUploader";
import { buttonClasses } from "@/components/ui/Button";
import {
  RENEWABLE_AD_TYPES,
  adTypeSummary,
  allowsContact,
  isRenewableAdType,
  // Mirrors getMaxImagesForAdType() in backend/utils/adValidation.js:
  // free -> 0, golden -> 2, premium -> 4. An ad that passes the client check
  // but not the server one comes back as a raw "Free ads cannot include photos"
  // toast, so the cap is applied here as well as there.
  maxImagesFor,
} from "@/lib/adRules";

const INDIAN_PHONE = /^[6-9]\d{9}$/;

const EMPTY = {
  title: "",
  whatsapp: "",
  contact: "",
  telegram: "",
  gender: "",
  services: [],
  category: "",
  state: "",
  city: "",
  location: "",
  age: "",
  about: "",
  adType: "free",
};

/**
 * Post / edit / renew an ad.
 *
 * POST   /api/v1/product/add                 multipart, files under "files"
 * PUT    /api/v1/product/update/{id}         multipart + existingImages JSON
 * PUT    /api/v1/product/update/{id} renew=1 renewal of an expired ad
 * PUT    /api/v1/product/admin/update/{id}   admin edit; status/expiry kept
 *
 * Body field names, the category slug mapping and the "terms: yes" flag all
 * match what the backend already expects.
 */
export function AdForm({
  editingAd = null,
  onSaved,
  defaultState = "",
  defaultCity = "",
  renewMode = false,
  adminMode = false,
}) {
  const router = useRouter();
  const requiresTerms = !adminMode && !renewMode;

  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [existing, setExisting] = useState([]);
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);

  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [locationOptions, setLocationOptions] = useState([]);

  /* ---------------- Locations (single /states call, cascaded in memory) ---- */

  useEffect(() => {
    fetchStatesClient().then(setStates);
  }, []);

  const stateObj = useMemo(
    () => states.find((s) => s.name === form.state),
    [states, form.state],
  );

  /*
   * Only the categories the site offers are choices for a new ad. An ad that
   * already sits in one of the hidden categories (Massage, Couple Friendly)
   * keeps its own option while it is open for editing, otherwise the select
   * would show the placeholder and the saved category would look lost.
   */
  const categoryOptions = useMemo(() => {
    const options = PUBLIC_CATEGORIES.map((c) => ({
      value: c.slug,
      label: c.name,
    }));
    if (form.category && !options.some((o) => o.value === form.category)) {
      const legacy = getCategory(form.category);
      if (legacy) options.push({ value: legacy.slug, label: legacy.name });
    }
    return options;
  }, [form.category]);

  useEffect(() => {
    const list = (stateObj?.cities || [])
      .map((c) => c.name)
      .sort((a, b) => a.localeCompare(b));
    setCities(list);
  }, [stateObj]);

  useEffect(() => {
    const cityObj = (stateObj?.cities || []).find((c) => c.name === form.city);
    const list = (cityObj?.locations || [])
      .map((l) => (typeof l === "string" ? l : l?.name))
      .filter(Boolean);
    setLocationOptions(list);
  }, [stateObj, form.city]);

  /* ---------------- Edit hydration ---------------- */

  useEffect(() => {
    if (!editingAd) {
      // Pre-fill a brand new ad with the user's own profile location.
      if (defaultState || defaultCity) {
        setForm((f) => ({
          ...f,
          state: defaultState || f.state,
          city: defaultCity || f.city,
        }));
      }
      return;
    }

    const services = Array.isArray(editingAd.services)
      ? editingAd.services
          .map((s) => (typeof s === "string" ? s : s?.service))
          .filter(Boolean)
      : String(editingAd.services || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const catSlug = String(editingAd.category || "")
      .toLowerCase()
      .trim();
    const category =
      catSlug === "escort" || catSlug === "call girls"
        ? "call-girls"
        : catSlug === "couple friendly"
          ? "couple-friendly"
          : catSlug;

    /*
     * A free ad can expire too, but it cannot be renewed as Free. The form
     * opens on Golden in that case so the first visible choice is a valid one.
     */
    const storedType = String(editingAd.adType || "free").toLowerCase();
    const adType = renewMode
      ? isRenewableAdType(storedType)
        ? storedType
        : "golden"
      : storedType;

    setForm({
      title: editingAd.title || "",
      whatsapp: editingAd.whatsapp || "",
      contact: editingAd.contact || "",
      telegram: editingAd.telegram || "",
      gender: editingAd.gender || "",
      services,
      category,
      state: editingAd.state || "",
      city: editingAd.city || "",
      location: editingAd.location || "",
      age: String(editingAd.age || ""),
      about: editingAd.about || "",
      adType,
    });
    setExisting(editingAd.productImg || []);
  }, [editingAd, defaultState, defaultCity, renewMode]);

  /* ---------------- Handlers ---------------- */

  const set = (key) => (e) => {
    const value = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleService = (service) => {
    setForm((f) => ({
      ...f,
      services: f.services.includes(service)
        ? f.services.filter((s) => s !== service)
        : [...f.services, service],
    }));
  };

  /* ---------------- Validation ---------------- */

  const validate = () => {
    const next = {};

    if (!form.title.trim()) next.title = "Title is required.";
    else if (form.title.trim().length < 10)
      next.title = "Title must be at least 10 characters.";
    else if (/\d/.test(form.title))
      next.title = "Title must not contain numbers.";

    // Golden and Premium collect contact details, so they are neither required
    // nor submitted for a free ad.
    if (allowsContact(form.adType)) {
      const wa = form.whatsapp.replace(/\D/g, "");
      if (!wa) next.whatsapp = "WhatsApp number is required.";
      else if (!INDIAN_PHONE.test(wa))
        next.whatsapp = "Enter a 10-digit number starting with 6–9.";

      const tel = form.contact.replace(/\D/g, "");
      if (!tel) next.contact = "Contact number is required.";
      else if (!INDIAN_PHONE.test(tel))
        next.contact = "Enter a 10-digit number starting with 6–9.";

      // Telegram is optional, but a filled-in handle must be usable: a dead
      // button would be worse than no button at all.
      if (form.telegram.trim() && !isValidTelegram(form.telegram))
        next.telegram = "Enter a @username or a 10-digit mobile number.";
    }

    if (!form.gender) next.gender = "Select a gender.";
    if (!form.category) next.category = "Select a category.";
    if (!form.state) next.state = "Select a state.";
    if (!form.city) next.city = "Select a city.";

    const age = Number(form.age);
    if (!form.age) next.age = "Age is required.";
    else if (!Number.isFinite(age) || age < 18)
      next.age = "You must be 18 or older.";
    else if (age > 99) next.age = "Enter a valid age.";

    if (!form.about.trim()) next.about = "Description is required.";
    else if (form.about.trim().length < 20)
      next.about = "Description must be at least 20 characters.";

    const totalImages = files.length + existing.length;
    const cap = maxImagesFor(form.adType);

    if (cap === 0) {
      // Free ads carry no photo at all, so having one is always wrong.
      if (totalImages > 0) {
        next.images =
          "Free ads cannot include photos. Remove the photo or upgrade to a paid ad.";
      }
    } else if (totalImages > cap) {
      next.images = `A ${form.adType} ad can have at most ${cap} photo${
        cap > 1 ? "s" : ""
      }. Remove ${totalImages - cap} or pick a higher ad type.`;
    } else if (totalImages === 0 && !adminMode) {
      next.images = editingAd
        ? "Keep an existing photo or upload a new one."
        : `Upload at least one photo.`;
    }

    if (requiresTerms && !accepted)
      next.terms = "You must accept the terms to publish.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  /* ---------------- Ad type change ---------------- */

  /**
   * Switching type has to drop whatever the new type disallows, otherwise the
   * user downgrades to Free and still has three photos queued, and only finds
   * out from the server after filling in the whole form.
   */
  const changeAdType = (nextType) => {
    setForm((f) => {
      const patch = { adType: nextType };

      const nextCap = maxImagesFor(nextType);
      if (nextCap === 0) {
        setFiles([]);
        setExisting([]);
      } else {
        if (files.length > nextCap) {
          setFiles(files.slice(0, nextCap));
        }
        if (existing.length > nextCap) {
          setExisting(existing.slice(0, nextCap));
        }
      }

      if (!allowsContact(nextType)) {
        patch.whatsapp = "";
        patch.contact = "";
        patch.telegram = "";
      }

      return { ...f, ...patch };
    });
  };

  /* ---------------- Submit ---------------- */

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      // Only premium ads carry contact details; sending empty strings keeps a
      // downgrade from leaving the old numbers on the record.
      if (allowsContact(form.adType)) {
        fd.append("whatsapp", form.whatsapp.replace(/\D/g, ""));
        fd.append("contact", form.contact.replace(/\D/g, ""));
        // Sent even when empty: that is how an edit clears a Telegram handle.
        fd.append("telegram", form.telegram.trim());
      }
      fd.append("gender", form.gender);
      fd.append("services", form.services.join(", "));
      fd.append("category", form.category);
      fd.append("state", form.state);
      fd.append("city", form.city);
      fd.append("location", form.location);
      fd.append("age", String(form.age));
      fd.append("about", form.about.trim());
      fd.append("adType", form.adType);
      // A renewal or an admin correction keeps the terms the ad already has;
      // only a new post has to accept them again.
      if (!editingAd) fd.append("terms", "yes");
      if (renewMode) fd.append("renew", "1");
      files.forEach((file) => fd.append("files", file));

      if (editingAd?._id) {
        const keepIds = (existing || [])
          .map((img) => img?.public_id)
          .filter(Boolean);
        fd.append("existingImages", JSON.stringify(keepIds));
      }

      let endpoint = API_ENDPOINTS.ADD_AD;
      let method = "POST";
      if (editingAd?._id) {
        endpoint = adminMode
          ? API_ENDPOINTS.ADMIN_UPDATE_AD(editingAd._id)
          : API_ENDPOINTS.UPDATE_AD(editingAd._id);
        method = "PUT";
      }

      const data = await authFetch(endpoint, { method, body: fd });

      let message;
      if (adminMode) {
        message = "Advertisement updated.";
      } else if (renewMode) {
        message =
          data?.message ||
          `Advertisement renewed as ${form.adType} and live again.`;
      } else if (editingAd) {
        message = "Ad updated and sent for approval.";
        if (data?.coinsDeducted > 0) {
          message = `Ad resubmitted. ${data.coinsDeducted} coins deducted.`;
        }
      } else {
        message = "Ad posted successfully!";
      }

      setSuccess({
        title: adminMode
          ? "Advertisement updated"
          : renewMode
            ? "Advertisement renewed"
            : editingAd
              ? "Ad updated"
              : "Your ad has been posted!",
        message,
        coins: data?.coins,
        // Only a new ad or a normal edit goes back into the moderation queue.
        review: !adminMode && !renewMode,
      });
      toast.success(message);
      onSaved?.(data);
    } catch (err) {
      const msg =
        err?.message || "We couldn't submit your ad. Please try again.";
      setErrors({ form: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Success screen ---------------- */

  if (success) {
    return (
      <div className="surface p-8 text-center sm:p-12">
        <span
          className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-success-soft text-success"
          aria-hidden="true"
        >
          <CheckCircle2 className="size-8" />
        </span>
        <h2 className="text-[24px] font-extrabold text-ink-900">
          {success.title}
        </h2>
        <p className="mx-auto mt-2.5 max-w-sm text-[15px] leading-relaxed text-ink-500">
          {success.message}
          {success.review ? " It will be reviewed and published shortly." : ""}
        </p>

        {typeof success.coins === "number" ? (
          <p className="mt-3 text-[14px] font-semibold text-ink-700">
            Coin balance: {success.coins}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => router.push("/my-dashboard")}
            className={buttonClasses("primary", "lg")}
          >
            Go to My Ads
          </button>
          {!adminMode && !renewMode ? (
            <button
              type="button"
              onClick={() => {
                setSuccess(null);
                setForm(EMPTY);
                setFiles([]);
                setExisting([]);
                setAccepted(false);
              }}
              className={buttonClasses("secondary", "lg")}
            >
              Post another ad
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  // Contact details are only part of a Golden or Premium ad, so they are
  // not required for a free one.
  const needsContact = allowsContact(form.adType);
  const canSubmit =
    form.title &&
    (!needsContact || (form.contact && form.whatsapp)) &&
    form.gender &&
    form.category &&
    form.state &&
    form.city &&
    form.age &&
    form.about &&
    form.adType &&
    (!requiresTerms || accepted);

  const adTypeChoices = renewMode
    ? AD_TYPES.filter((type) => RENEWABLE_AD_TYPES.includes(type.value))
    : AD_TYPES;

  const photoCap = maxImagesFor(form.adType);
  const photoHint =
    photoCap === 0
      ? "Free ads do not include photos. Upgrade to Golden or Premium to add them."
      : renewMode
        ? `Keep your current photos or replace them. Up to ${photoCap}. The first is the main one.`
        : `Up to ${photoCap} photo${photoCap > 1 ? "s" : ""}. The first is the main one.`;

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {errors.form ? (
        <div
          role="alert"
          className="rounded-[10px] border border-danger bg-danger-soft px-4 py-3 text-[13.5px] font-medium text-red-700"
        >
          {errors.form}
        </div>
      ) : null}

      {/* ---------- 1. Identity ---------- */}
      <FormSection
        step={1}
        title="I am a"
        description="Who is this ad for?"
      >
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {GENDERS.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => {
                setForm((f) => ({ ...f, gender: g.value }));
                setErrors((e) => ({ ...e, gender: undefined }));
              }}
              aria-pressed={form.gender === g.value}
              className={cn(
                "h-11 rounded-[10px] border text-[13.5px] font-semibold transition-colors",
                form.gender === g.value
                  ? "border-brand-500 bg-brand-500 text-ink-900"
                  : "border-hairline bg-white text-ink-700 hover:border-ink-300",
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
        {errors.gender ? (
          <p role="alert" className="text-[12px] font-medium text-danger">
            ⚠ {errors.gender}
          </p>
        ) : null}
      </FormSection>

      {/* ---------- 2. Ad information ---------- */}
      <FormSection
        step={2}
        title="Ad information"
        description="The details people will see."
      >
        <Field
          label="Title"
          required
          error={errors.title}
          hint="At least 10 characters. No numbers."
          htmlFor="af-title"
        >
          <Input
            id="af-title"
            value={form.title}
            onChange={set("title")}
            placeholder="Looking for genuine friends in Delhi"
            invalid={Boolean(errors.title)}
            maxLength={80}
          />
          <CharCount value={form.title} max={80} />
        </Field>

        {/* Contact details are a Golden and Premium feature. A free ad renders no
            fields at all — a greyed-out pair of boxes the user cannot fill in
            reads as a broken form rather than a rule. */}
        {needsContact ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="WhatsApp number"
              required
              error={errors.whatsapp}
              hint="10-digit mobile number"
              htmlFor="af-wa"
            >
              <Input
                id="af-wa"
                type="tel"
                inputMode="numeric"
                value={form.whatsapp}
                onChange={set("whatsapp")}
                placeholder="Your WhatsApp number"
                invalid={Boolean(errors.whatsapp)}
              />
            </Field>

            <Field
              label="Contact number"
              required
              error={errors.contact}
              hint="10-digit mobile number"
              htmlFor="af-contact"
            >
              <Input
                id="af-contact"
                type="tel"
                inputMode="numeric"
                value={form.contact}
                onChange={set("contact")}
                placeholder="Your contact number"
                invalid={Boolean(errors.contact)}
              />
            </Field>

            <Field
              label="Telegram (optional)"
              error={errors.telegram}
              hint="@username or 10-digit number"
              htmlFor="af-telegram"
            >
              <Input
                id="af-telegram"
                type="text"
                value={form.telegram}
                onChange={set("telegram")}
                placeholder="@yourname or mobile number"
                invalid={Boolean(errors.telegram)}
              />
            </Field>
          </div>
        ) : (
          <p className="rounded-[10px] border border-hairline bg-ink-50 px-4 py-3 text-[13px] leading-relaxed text-ink-500">
            <strong className="font-semibold text-ink-700">
              No contact details on this ad type.
            </strong>{" "}
            Golden and Premium ads include your phone number and WhatsApp, plus
            an optional Telegram ID. Call, WhatsApp and Telegram buttons appear
            to visitors on the ad&apos;s own page. {adTypeSummary(form.adType)}
          </p>
        )}

        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-ink-700">Services</p>
          <ul className="flex flex-wrap gap-2">
            {SERVICES_LIST.map((s) => (
              <li key={s}>
                <Chip
                  active={form.services.includes(s)}
                  onClick={() => toggleService(s)}
                >
                  {s}
                </Chip>
              </li>
            ))}
          </ul>
          {form.services.length ? (
            <p className="mt-2 text-[12px] text-ink-500">
              {form.services.length} selected
            </p>
          ) : null}
        </div>
      </FormSection>

      {/* ---------- 3. Media ---------- 
          A free ad has no photo allowance, so the uploader is replaced by a
          note rather than shown with a cap of zero, which would render as a
          broken empty picker. */}
      {photoCap > 0 ? (
        <FormSection step={3} title="Photos" description={photoHint}>
          <PhotoUploader
            files={files}
            existing={existing}
            max={photoCap}
            onChange={setFiles}
            onRemoveExisting={(_, index) =>
              setExisting((prev) => prev.filter((__, i) => i !== index))
            }
            error={errors.images}
          />
        </FormSection>
      ) : (
        <FormSection
          step={3}
          title="Photos"
          description="Free ads do not include photos."
        >
          <p className="rounded-[10px] border border-hairline bg-ink-50 px-4 py-3 text-[13px] leading-relaxed text-ink-500">
            Free ads run without a photo. Upgrade this ad to Golden (2 photos) or
            Premium (4 photos) to add one — you can change the ad type before
            you submit it.
          </p>
          {errors.images ? (
            <p
              role="alert"
              className="mt-2 text-[12.5px] font-medium text-red-600"
            >
              {errors.images}
            </p>
          ) : null}
        </FormSection>
      )}

      {/* ---------- 4. Basic information ---------- */}
      <FormSection
        step={4}
        title="Basic information"
        description="Where and who this ad is for."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Age" required error={errors.age} htmlFor="af-age">
            <Input
              id="af-age"
              type="number"
              inputMode="numeric"
              min={18}
              max={99}
              value={form.age}
              onChange={set("age")}
              placeholder="25"
              invalid={Boolean(errors.age)}
            />
          </Field>

          <Field
            label="Category"
            required
            error={errors.category}
            htmlFor="af-category"
          >
            <Select
              id="af-category"
              value={form.category}
              onChange={set("category")}
              placeholder="Select category"
              options={categoryOptions}
              invalid={Boolean(errors.category)}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="State" required error={errors.state} htmlFor="af-state">
            <Select
              id="af-state"
              value={form.state}
              onChange={(e) => {
                setForm((f) => ({
                  ...f,
                  state: e.target.value,
                  city: "",
                  location: "",
                }));
                setErrors((p) => ({ ...p, state: undefined, city: undefined }));
              }}
              options={states.map((s) => ({ value: s.name, label: s.name }))}
              placeholder="Select state"
              invalid={Boolean(errors.state)}
            />
          </Field>

          <Field label="City" required error={errors.city} htmlFor="af-city">
            <Select
              id="af-city"
              value={form.city}
              onChange={(e) => {
                setForm((f) => ({ ...f, city: e.target.value, location: "" }));
                setErrors((p) => ({ ...p, city: undefined }));
              }}
              options={cities.map((c) => ({ value: c, label: c }))}
              placeholder={form.state ? "Select city" : "Select state first"}
              disabled={!form.state}
              invalid={Boolean(errors.city)}
            />
          </Field>

          {/*
              The locality is picked from the admin's list for that city, never
              typed. When the city has no localities configured the field shows
              a single locked option reading "Whole city" and the ad is filed
              against the city itself. A free-text box here let anyone invent an
              area, which then produced an /area page holding one ad and nothing
              worth ranking.
            */}
          <Field
            label="Area / locality"
            hint={
              locationOptions.length
                ? "Pick one of this city's areas"
                : "No areas set up for this city yet"
            }
            htmlFor="af-location"
          >
            <Select
              id="af-location"
              value={form.location}
              onChange={set("location")}
              options={
                locationOptions.length
                  ? locationOptions.map((l) => ({ value: l, label: l }))
                  : [{ value: "", label: `Whole city (${form.city})` }]
              }
              placeholder={
                form.city ? `Whole city (${form.city})` : "Select city first"
              }
              disabled={!form.city || !locationOptions.length}
            />
          </Field>
        </div>

        <Field
          label="Description"
          required
          error={errors.about}
          hint="Describe yourself or what you are looking for."
          htmlFor="af-about"
        >
          <Textarea
            id="af-about"
            rows={6}
            value={form.about}
            onChange={set("about")}
            placeholder="Describe yourself…"
            invalid={Boolean(errors.about)}
            maxLength={1500}
          />
          <CharCount value={form.about} max={1500} />
        </Field>
      </FormSection>

      {/* ---------- 5. Ad type ---------- */}
      <FormSection
        step={5}
        title={renewMode ? "Renewal plan" : "Ad type"}
        description={
          renewMode
            ? "Choose Golden or Premium to make this ad live again."
            : adminMode
              ? "Changing the type also changes the photo allowance."
              : "Paid types get boosted visibility."
        }
      >
        <ul
          className={cn(
            "grid gap-2.5",
            renewMode ? "sm:grid-cols-2" : "sm:grid-cols-3",
          )}
        >
          {adTypeChoices.map((type) => {
            const active = form.adType === type.value;
            const Icon =
              type.value === "premium"
                ? Crown
                : type.value === "golden"
                  ? Sparkles
                  : CheckCircle2;
            return (
              <li key={type.value}>
                <button
                  type="button"
                  onClick={() => changeAdType(type.value)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full flex-col items-start gap-1 rounded-[10px] border p-3.5 text-left transition-colors",
                    active
                      ? "border-brand-500 bg-brand-50"
                      : "border-hairline bg-white hover:border-ink-300",
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <Icon
                      className={cn(
                        "size-4",
                        active ? "text-brand-700" : "text-ink-400",
                      )}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        "text-[14px] font-bold",
                        active ? "text-brand-700" : "text-ink-900",
                      )}
                    >
                      {type.label}
                    </span>
                  </span>
                  <span className="text-[12.5px] font-semibold text-ink-600">
                    {type.coins} coins
                  </span>
                  {/* What the type actually includes, so the choice is made on
                      the rules rather than discovered at save time. */}
                  <span className="text-[11.5px] leading-snug text-ink-400">
                    {adTypeSummary(type.value)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {form.adType !== "free" ? (
          <p className="text-[12.5px] text-ink-500">
            {form.adType === "golden" ? "Golden" : "Premium"} ads cost{" "}
            {AD_TYPE_COSTS[form.adType]} coins. Your current balance is used
            automatically.
          </p>
        ) : null}
        {renewMode ? (
          <p className="text-[12.5px] text-ink-500">
            Renewing makes the ad live immediately for a fresh{" "}
            {form.adType === "golden" ? "4-day" : "1-week"} window.
          </p>
        ) : null}
      </FormSection>

      {/* ---------- 6. Submit ---------- */}
      <FormSection
        title={renewMode ? "Renew" : adminMode ? "Save changes" : "Submit"}
        description={
          renewMode
            ? "Confirm the plan and make the ad live again."
            : adminMode
              ? "This edits the ad without changing its status or expiry."
              : "Review and publish."
        }
      >
        {requiresTerms ? (
          <>
            <Checkbox
              id="af-terms"
              checked={accepted}
              onChange={(e) => {
                setAccepted(e.target.checked);
                setErrors((p) => ({ ...p, terms: undefined }));
              }}
              label={
                <>
                  I agree to the{" "}
                  <a
                    href="/terms"
                    target="_blank"
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    terms and conditions
                  </a>{" "}
                  and confirm that all submitted information is accurate.
                </>
              }
            />
            {errors.terms ? (
              <p role="alert" className="text-[12px] font-medium text-danger">
                ⚠ {errors.terms}
              </p>
            ) : null}
          </>
        ) : null}

        <button
          type="submit"
          disabled={loading || !canSubmit}
          className={buttonClasses("primary", "xl", "w-full")}
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          {loading
            ? renewMode
              ? "Renewing advertisement…"
              : adminMode
                ? "Saving changes…"
                : editingAd
                  ? "Updating advertisement…"
                  : "Publishing advertisement…"
            : renewMode
              ? "Renew advertisement"
              : adminMode
                ? "Save changes"
                : editingAd
                  ? "Update advertisement"
                  : "Publish advertisement"}
        </button>

        <p className="text-center text-[12px] text-ink-400">
          {renewMode
            ? "The ad goes live as soon as the renewal is confirmed."
            : adminMode
              ? "Status, approval date and expiry date are left untouched."
              : "Ads are reviewed by our moderators before going live."}
        </p>
      </FormSection>
    </form>
  );
}
