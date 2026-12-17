"use client";

import { useMemo, useState } from "react";
import { MapPin, Plus, Trash2, RefreshCw, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { useStates } from "@/components/admin/hooks";
import { Input, Field, Select } from "@/components/ui/Form";
import { ConfirmDialog } from "@/components/ui/Modal";
import { buttonClasses } from "@/components/ui/Button";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { Badge } from "@/components/ui/Badge";

/**
 * State / city / location CRUD.
 * POST   /api/v1/location/admin/add-state        { name }
 * POST   /api/v1/location/admin/add-city         { stateName, cityName }
 * POST   /api/v1/location/admin/add-location     { stateName, cityName, locationName }
 * DELETE /api/v1/location/admin/delete-state/{stateId}
 * POST   /api/v1/location/admin/delete-city      { stateId, cityName }
 * POST   /api/v1/location/admin/delete-location  { stateName, cityName, locationName }
 */
export function AdminLocations() {
  const { states, loading, reload } = useStates();

  const [newState, setNewState] = useState("");
  const [cityState, setCityState] = useState("");
  const [newCity, setNewCity] = useState("");
  const [locState, setLocState] = useState("");
  const [locCity, setLocCity] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);

  const locCities = useMemo(
    () =>
      (states.find((s) => s.name === locState)?.cities || []).map((c) => c.name),
    [states, locState],
  );

  const run = async (key, fn, successMessage) => {
    setBusy(key);
    try {
      const data = await fn();
      if (data && data.success === false) {
        throw new Error(data.message || "Request failed");
      }
      toast.success(successMessage);
      reload();
      return true;
    } catch (err) {
      toast.error(err.message || "Request failed");
      return false;
    } finally {
      setBusy("");
    }
  };

  const addState = (e) => {
    e.preventDefault();
    if (!newState.trim()) {
      setErrors({ state: "Please enter a state name." });
      return;
    }
    setErrors({});
    run(
      "state",
      () =>
        authFetch(API_ENDPOINTS.ADMIN_ADD_STATE, {
          method: "POST",
          body: JSON.stringify({ name: newState.trim() }),
        }),
      `${newState.trim()} added`,
    ).then((ok) => ok && setNewState(""));
  };

  const addCity = (e) => {
    e.preventDefault();
    if (!cityState || !newCity.trim()) {
      setErrors({
        city: "Please select a state and enter a city name.",
      });
      return;
    }
    setErrors({});
    run(
      "city",
      () =>
        authFetch(API_ENDPOINTS.ADMIN_ADD_CITY, {
          method: "POST",
          body: JSON.stringify({ stateName: cityState, cityName: newCity.trim() }),
        }),
      `${newCity.trim()} added to ${cityState}`,
    ).then((ok) => ok && setNewCity(""));
  };

  const addLocation = (e) => {
    e.preventDefault();
    if (!locState || !locCity || !newLocation.trim()) {
      setErrors({
        location: "Please select state, city and enter a location name.",
      });
      return;
    }
    setErrors({});
    run(
      "location",
      () =>
        authFetch(API_ENDPOINTS.ADMIN_ADD_LOCATION, {
          method: "POST",
          body: JSON.stringify({
            stateName: locState,
            cityName: locCity,
            locationName: newLocation.trim(),
          }),
        }),
      `${newLocation.trim()} added`,
    ).then((ok) => ok && setNewLocation(""));
  };

  const executeConfirm = async () => {
    const { kind, ...payload } = confirm;
    const map = {
      state: () =>
        authFetch(API_ENDPOINTS.ADMIN_DELETE_STATE(payload.stateId), {
          method: "DELETE",
        }),
      city: () =>
        authFetch(API_ENDPOINTS.ADMIN_DELETE_CITY, {
          method: "POST",
          body: JSON.stringify({
            stateId: payload.stateId,
            cityName: payload.cityName,
          }),
        }),
      location: () =>
        authFetch(API_ENDPOINTS.ADMIN_DELETE_LOCATION, {
          method: "POST",
          body: JSON.stringify({
            stateName: payload.stateName,
            cityName: payload.cityName,
            locationName: payload.locationName,
          }),
        }),
    };
    const ok = await run(kind, map[kind], `${payload.label} deleted`);
    return ok;
  };

  return (
    <AdminShell
      title="States & cities"
      description="Manage the location taxonomy that drives every listing URL."
      actions={
        <button
          type="button"
          onClick={reload}
          className={buttonClasses("secondary", "iconSm", "shrink-0")}
          aria-label="Refresh"
          title="Refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      }
    >
      {/* Create forms */}
      <div className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={addState} className="surface p-5">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-900">
            <Plus className="size-4 text-brand-500" aria-hidden="true" />
            Add a state
          </h2>
          <div className="mt-4">
            <Field label="State name" required error={errors.state} htmlFor="ns-state">
              <Input
                id="ns-state"
                value={newState}
                onChange={(e) => {
                  setNewState(e.target.value);
                  setErrors({});
                }}
                placeholder="e.g. Tamil Nadu"
              />
            </Field>
          </div>
          <button
            type="submit"
            disabled={busy === "state" || !newState.trim()}
            className={buttonClasses("primary", "md", "mt-4 w-full")}
          >
            {busy === "state" ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Add state
          </button>
        </form>

        <form onSubmit={addCity} className="surface p-5">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-900">
            <Plus className="size-4 text-brand-500" aria-hidden="true" />
            Add a city
          </h2>
          <div className="mt-4 space-y-3.5">
            <Field label="State" required htmlFor="nc-state">
              <Select
                id="nc-state"
                value={cityState}
                onChange={(e) => {
                  setCityState(e.target.value);
                  setErrors({});
                }}
                options={states.map((s) => ({ value: s.name, label: s.name }))}
                placeholder="Choose state"
              />
            </Field>
            <Field label="City name" required error={errors.city} htmlFor="nc-city">
              <Input
                id="nc-city"
                value={newCity}
                onChange={(e) => {
                  setNewCity(e.target.value);
                  setErrors({});
                }}
                placeholder="e.g. Chennai"
              />
            </Field>
          </div>
          <button
            type="submit"
            disabled={busy === "city" || !cityState || !newCity.trim()}
            className={buttonClasses("primary", "md", "mt-4 w-full")}
          >
            {busy === "city" ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Add city
          </button>
        </form>

        <form onSubmit={addLocation} className="surface p-5">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-900">
            <Plus className="size-4 text-brand-500" aria-hidden="true" />
            Add an area
          </h2>
          <div className="mt-4 space-y-3.5">
            <Field label="State" required htmlFor="nl-state">
              <Select
                id="nl-state"
                value={locState}
                onChange={(e) => {
                  setLocState(e.target.value);
                  setLocCity("");
                  setErrors({});
                }}
                options={states.map((s) => ({ value: s.name, label: s.name }))}
                placeholder="Choose state"
              />
            </Field>
            <Field label="City" required htmlFor="nl-city">
              <Select
                id="nl-city"
                value={locCity}
                onChange={(e) => {
                  setLocCity(e.target.value);
                  setErrors({});
                }}
                options={locCities.map((c) => ({ value: c, label: c }))}
                placeholder={locState ? "Choose city" : "Select a state first"}
                disabled={!locState}
              />
            </Field>
            <Field
              label="Location name"
              required
              error={errors.location}
              htmlFor="nl-name"
            >
              <Input
                id="nl-name"
                value={newLocation}
                onChange={(e) => {
                  setNewLocation(e.target.value);
                  setErrors({});
                }}
                placeholder="e.g. Nungambakkam"
              />
            </Field>
          </div>
          <button
            type="submit"
            disabled={busy === "location" || !locState || !locCity || !newLocation.trim()}
            className={buttonClasses("primary", "md", "mt-4 w-full")}
          >
            {busy === "location" ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Add area
          </button>
        </form>
      </div>

      {/* Tree */}
      <div className="surface mt-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-hairline bg-ink-50 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-900">
            <MapPin className="size-4 text-ink-400" aria-hidden="true" />
            Current taxonomy
          </h2>
          <Badge tone="neutral" size="md">
            {states.length} states
          </Badge>
        </div>

        {loading ? (
          <div className="p-5">
            <div className="skeleton h-40 w-full" />
          </div>
        ) : states.length ? (
          <ul className="divide-y divide-hairline">
            {states.map((state) => (
              <li key={state._id} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[14.5px] font-bold text-ink-900">
                    {state.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirm({
                        kind: "state",
                        stateId: state._id,
                        label: state.name,
                        title: `Delete ${state.name}?`,
                        body: "This removes the state and every city inside it. Ads in those cities will not be deleted, but the listing URLs will stop working.",
                      })
                    }
                    className={buttonClasses("ghost", "sm", "text-danger hover:bg-danger-soft")}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Delete state
                  </button>
                </div>

                <ul className="mt-3 space-y-2">
                  {(state.cities || []).map((city) => (
                    <li
                      key={city._id || city.name}
                      className="rounded-[10px] border border-hairline bg-ink-50 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[13.5px] font-semibold text-ink-800">
                          {city.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirm({
                              kind: "city",
                              stateId: state._id,
                              cityName: city.name,
                              label: city.name,
                              title: `Delete ${city.name}?`,
                              body: "The city and its areas will be removed from the taxonomy.",
                            })
                          }
                          className={buttonClasses("ghost", "sm", "text-danger hover:bg-danger-soft")}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Delete city
                        </button>
                      </div>

                      {(city.locations || []).length ? (
                        <ul className="mt-2.5 flex flex-wrap gap-1.5">
                          {city.locations.map((loc) => {
                            const name = typeof loc === "string" ? loc : loc?.name;
                            if (!name) return null;
                            return (
                              <li key={name}>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white py-1 pl-2.5 pr-1 text-[11.5px] font-medium text-ink-600">
                                  <MapPin className="size-3 text-ink-400" aria-hidden="true" />
                                  {name}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirm({
                                        kind: "location",
                                        stateName: state.name,
                                        cityName: city.name,
                                        locationName: name,
                                        label: name,
                                        title: `Delete ${name}?`,
                                        body: "This area will no longer be available as a listing filter.",
                                      })
                                    }
                                    aria-label={`Delete ${name}`}
                                    className="grid size-5 place-items-center rounded-full text-ink-400 transition-colors hover:bg-danger-soft hover:text-danger"
                                  >
                                    <Trash2 className="size-3" />
                                  </button>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="mt-2 text-[11.5px] text-ink-400">
                          No areas defined
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-[14px] text-ink-500">
            No states yet. Add your first state above.
          </p>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={executeConfirm}
        title={confirm?.title || "Are you sure?"}
        confirmLabel="Delete"
      >
        <p className="text-[14px] leading-relaxed text-ink-600">
          {confirm?.body}
        </p>
      </ConfirmDialog>
    </AdminShell>
  );
}
