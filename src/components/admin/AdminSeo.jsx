"use client";

import { useState } from "react";
import { Search, Loader2, Info, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { useStates } from "@/components/admin/hooks";
import { Input, Field, Select, Textarea } from "@/components/ui/Form";
import { CharCount } from "@/components/forms/FormSection";
import { buttonClasses } from "@/components/ui/Button";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { CATEGORIES } from "@/lib/categories";
import { useMemo } from "react";

/**
 * City-wise SEO records.
 * POST /api/v1/seo/admin/update
 *      { category, state, city, location, title, description, keywords,
 *        htmlSnippet, linkTag }
 *
 * A more specific record (with city) overrides a category-level one, which is
 * how the backend resolves /api/v1/seo on the listing pages.
 */
export function AdminSeo() {
  const { states } = useStates();

  const [category, setCategory] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [location, setLocation] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [keywords, setKeywords] = useState("");
  const [linkTag, setLinkTag] = useState("");
  const [htmlSnippet, setHtmlSnippet] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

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

  const submit = async (e) => {
    e.preventDefault();

    const next = {};
    if (!category) next.category = "Choose a category.";
    if (state && !city) next.city = "City is required when a state is selected.";
    if (city && !state) next.state = "State is required when a city is selected.";
    if (title && title.length > 60) next.title = "Keep the title under 60 characters.";
    if (description && description.length > 155)
      next.description = "Keep the description under 155 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const data = await authFetch(API_ENDPOINTS.ADMIN_UPDATE_SEO_DATA, {
        method: "POST",
        body: JSON.stringify({
          category,
          state,
          city,
          location,
          title,
          description,
          keywords,
          htmlSnippet,
          linkTag,
        }),
      });
      if (data?.success === false) {
        throw new Error(data.message || "Update failed");
      }
      toast.success("SEO data saved");
      setTitle("");
      setDescription("");
      setKeywords("");
      setLinkTag("");
      setHtmlSnippet("");
    } catch (err) {
      toast.error(err.message || "Could not save the SEO record");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="SEO management"
      description="Override titles, descriptions and body copy per category, city or area."
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="surface p-5">
          <h2 className="text-[15px] font-bold text-ink-900">Target scope</h2>
          <p className="mt-1 text-[13px] text-ink-500">
            Leave state, city and area blank to apply the record to the whole
            category.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Category" required error={errors.category} htmlFor="seo-cat">
              <Select
                id="seo-cat"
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

            <Field label="State" hint="Optional" htmlFor="seo-state">
              <Select
                id="seo-state"
                value={state}
                onChange={(e) => {
                  setState(e.target.value);
                  setCity("");
                  setLocation("");
                  setErrors({});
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
                htmlFor="seo-city"
              >
                <Select
                  id="seo-city"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setLocation("");
                    setErrors({});
                  }}
                  options={cities}
                  placeholder="Choose city"
                  invalid={Boolean(errors.city)}
                />
              </Field>
            ) : null}

            {state && city ? (
              <Field label="Area" hint="Optional" htmlFor="seo-location">
                <Select
                  id="seo-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  options={locations.map((l) => ({ value: l, label: l }))}
                  placeholder="Whole city"
                />
              </Field>
            ) : null}
          </div>

          {state && !city ? (
            <p className="mt-3 flex items-center gap-2 text-[12.5px] font-medium text-warning">
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              City is mandatory when a state is selected.
            </p>
          ) : null}
        </div>

        <div className="surface p-5">
          <h2 className="text-[15px] font-bold text-ink-900">Meta tags</h2>

          <div className="mt-4 space-y-4">
            <Field
              label="Meta title"
              error={errors.title}
              hint="Leave blank to use the generated title."
              htmlFor="seo-title"
            >
              <Input
                id="seo-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="e.g. Call Girls in Chennai - apsara of india"
                invalid={Boolean(errors.title)}
                maxLength={90}
              />
              <CharCount value={title} max={60} />
            </Field>

            <Field
              label="Meta description"
              error={errors.description}
              hint="Leave blank to use the generated description."
              htmlFor="seo-desc"
            >
              <Textarea
                id="seo-desc"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setErrors((p) => ({ ...p, description: undefined }));
                }}
                placeholder="Find verified profiles in Chennai…"
                invalid={Boolean(errors.description)}
                maxLength={200}
              />
              <CharCount value={description} max={155} />
            </Field>

            <Field
              label="Meta keywords"
              hint="Comma separated"
              htmlFor="seo-keywords"
            >
              <Textarea
                id="seo-keywords"
                rows={2}
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="call girls in chennai, companionship in chennai"
              />
            </Field>

            <Field
              label="Link tags"
              hint="Rendered inside <head>. Canonical tags are ignored — the app manages those."
              htmlFor="seo-linktag"
            >
              <Textarea
                id="seo-linktag"
                rows={4}
                value={linkTag}
                onChange={(e) => setLinkTag(e.target.value)}
                placeholder='<meta property="og:image:alt" content="…" />'
                className="font-mono text-[12.5px]"
              />
            </Field>

            <Field
              label="HTML snippet"
              hint="Rendered at the bottom of the listing page, above the footer."
              htmlFor="seo-html"
            >
              <Textarea
                id="seo-html"
                rows={5}
                value={htmlSnippet}
                onChange={(e) => setHtmlSnippet(e.target.value)}
                placeholder="<div>…</div>"
                className="font-mono text-[12.5px]"
              />
            </Field>
          </div>
        </div>

        <div className="surface flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-500">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Records are resolved most-specific-first: area, then city, then
            category.
          </p>
          <button
            type="submit"
            disabled={saving || !category || (Boolean(state) && !city)}
            className={buttonClasses("primary", "lg", "w-full shrink-0 sm:w-auto")}
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="size-4" aria-hidden="true" />
            )}
            {saving ? "Saving…" : "Save SEO record"}
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
