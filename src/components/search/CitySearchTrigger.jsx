"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search, RotateCcw } from "lucide-react";
import { PUBLIC_CATEGORIES } from "@/lib/categories";
import { slugify } from "@/lib/slug";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/**
 * Category / state / city / location picker.
 *
 * Replaces the React app's inline <select> modal. Navigates to the canonical
 * slug URL, so every search it produces is a real, indexable page.
 */
export function CitySearchTrigger({
  states,
  currentCategory = "",
  currentState = "",
  currentCity = "",
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const [category, setCategory] = useState(currentCategory);
  const [state, setState] = useState(currentState);
  const [city, setCity] = useState(currentCity);
  const [location, setLocation] = useState("");

  const stateObj = useMemo(
    () => states.find((s) => s.name === state),
    [states, state],
  );
  const cityObj = useMemo(
    () => (stateObj?.cities || []).find((c) => c.name === city),
    [stateObj, city],
  );

  const cities = useMemo(
    () =>
      (stateObj?.cities || [])
        .map((c) => c.name)
        .sort((a, b) => a.localeCompare(b)),
    [stateObj],
  );

  const locations = useMemo(
    () =>
      (cityObj?.locations || [])
        .map((l) => (typeof l === "string" ? l : l?.name))
        .filter(Boolean),
    [cityObj],
  );

  const canSearch = Boolean(category && state && city);

  const go = () => {
    if (!canSearch) return;
    const cat = category || "call-girls";
    let url = `/${cat}/${slugify(city)}`;
    if (location) url += `/${slugify(location)}`;
    setOpen(false);
    router.push(url);
  };

  const label = currentCity
    ? currentLocationLabel(currentState, currentCity)
    : "Select category, state & city";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full border border-hairline bg-white px-4",
          "text-[13.5px] font-semibold text-ink-700 shadow-sm transition-colors hover:border-brand-300",
        )}
        aria-haspopup="dialog"
      >
        <MapPin className="size-4 shrink-0 text-brand-500" aria-hidden="true" />
        <span className="max-w-[52vw] truncate sm:max-w-none">{label}</span>
        <span
          className="ml-1 grid size-6 shrink-0 place-items-center rounded-full bg-brand-500 text-ink-900"
          aria-hidden="true"
        >
          <Search className="size-3.5" />
        </span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Search profiles"
        description="Category, state and city are required."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setCategory("");
                setState("");
                setCity("");
                setLocation("");
              }}
              className={buttonClasses("secondary", "md", "flex-1 sm:flex-none")}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={go}
              disabled={!canSearch}
              data-autofocus
              className={buttonClasses("primary", "md", "flex-1 sm:flex-none")}
            >
              <Search className="size-4" aria-hidden="true" />
              Search
            </button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cs-category"
              className="mb-1.5 block text-[13px] font-semibold text-ink-700"
            >
              Category <span className="text-danger">*</span>
            </label>
            <Select
              id="cs-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={PUBLIC_CATEGORIES.map((c) => ({
                value: c.slug,
                label: c.name,
              }))}
              placeholder="Choose category"
            />
          </div>

          <div>
            <label
              htmlFor="cs-state"
              className="mb-1.5 block text-[13px] font-semibold text-ink-700"
            >
              State <span className="text-danger">*</span>
            </label>
            <Select
              id="cs-state"
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setCity("");
                setLocation("");
              }}
              options={states.map((s) => ({ value: s.name, label: s.name }))}
              placeholder="Choose state"
            />
          </div>

          <div>
            <label
              htmlFor="cs-city"
              className="mb-1.5 block text-[13px] font-semibold text-ink-700"
            >
              City <span className="text-danger">*</span>
            </label>
            <Select
              id="cs-city"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setLocation("");
              }}
              options={cities.map((c) => ({ value: c, label: c }))}
              placeholder={state ? "Choose city" : "Select a state first"}
              disabled={!state}
            />
          </div>

          <div>
            <label
              htmlFor="cs-location"
              className="mb-1.5 block text-[13px] font-semibold text-ink-700"
            >
              Area / Locality
            </label>
            <Select
              id="cs-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              options={locations.map((l) => ({ value: l, label: l }))}
              placeholder="Whole city"
              disabled={!city}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}

function currentLocationLabel(state, city) {
  return state ? `${city} — ${state}` : city;
}
