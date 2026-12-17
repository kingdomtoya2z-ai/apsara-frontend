"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch, useAuth } from "@/context/AuthContext";
import { fetchStatesClient } from "@/lib/statesClient";
import { safeStr } from "@/lib/utils";
import { Field, Input, Select } from "@/components/ui/Form";
import { SingleImageUploader } from "@/components/forms/PhotoUploader";
import { buttonClasses } from "@/components/ui/Button";

const INDIAN_PHONE = /^[6-9]\d{9}$/;

/**
 * Update profile.
 * PUT /api/v1/user/update/{userId}  multipart, image field name is "file"
 * Email is intentionally read-only — the backend ties it to verification.
 */
export function ProfileEditor() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNo: "",
    zipCode: "",
    address: "",
    state: "",
    city: "",
  });
  const [file, setFile] = useState(null);
  const [states, setStates] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStatesClient().then(setStates);
  }, []);

  useEffect(() => {
    if (!user) return;
    setForm({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      phoneNo: safeStr(user.phoneNo),
      zipCode: safeStr(user.zipCode),
      address: safeStr(user.address),
      state: user.state || "",
      city: user.city || "",
    });
  }, [user]);

  const stateObj = useMemo(
    () => states.find((s) => s.name === form.state),
    [states, form.state],
  );
  const cities = useMemo(
    () =>
      (stateObj?.cities || [])
        .map((c) => c.name)
        .sort((a, b) => a.localeCompare(b)),
    [stateObj],
  );

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.firstName.trim()) next.firstName = "First name is required.";
    if (!form.lastName.trim()) next.lastName = "Last name is required.";

    const phone = form.phoneNo.replace(/\D/g, "");
    if (phone && !INDIAN_PHONE.test(phone))
      next.phoneNo = "Enter a valid 10-digit Indian mobile number.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("firstName", form.firstName.trim());
      fd.append("lastName", form.lastName.trim());
      fd.append("email", form.email);
      fd.append("phoneNo", form.phoneNo.replace(/\D/g, ""));
      fd.append("zipCode", form.zipCode);
      fd.append("address", form.address);
      fd.append("city", form.city);
      fd.append("state", form.state);
      fd.append("role", user?.role || "user");
      if (file) fd.append("file", file);

      const data = await authFetch(API_ENDPOINTS.UPDATE_USER(user._id), {
        method: "PUT",
        body: fd,
      });

      if (data?.user) setUser(data.user);
      toast.success(data?.message || "Profile updated");
    } catch (err) {
      toast.error(err.message || "Could not update your profile");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="surface rounded-[18px] p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">
          Public profile
        </p>
        <h2 className="mb-4 mt-1 font-display text-[21px] font-bold text-ink-900">
          Profile picture
        </h2>
        <SingleImageUploader
          file={file}
          existingUrl={user.profilePic || "/usericon.png"}
          onChange={setFile}
          label="Profile picture"
        />
      </div>

      <div className="surface rounded-[18px] p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">
          Your details
        </p>
        <h2 className="mt-1 font-display text-[22px] font-bold text-ink-900">
          Personal information
        </h2>
        <p className="mb-5 mt-1 text-[13px] leading-relaxed text-ink-500">
          This is what moderators see on your ads.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="First name"
            required
            error={errors.firstName}
            htmlFor="pf-first"
          >
            <Input
              id="pf-first"
              value={form.firstName}
              onChange={set("firstName")}
              placeholder="John"
              invalid={Boolean(errors.firstName)}
            />
          </Field>

          <Field
            label="Last name"
            required
            error={errors.lastName}
            htmlFor="pf-last"
          >
            <Input
              id="pf-last"
              value={form.lastName}
              onChange={set("lastName")}
              placeholder="Doe"
              invalid={Boolean(errors.lastName)}
            />
          </Field>

          <Field
            label="Email address"
            hint="Contact support to change your email"
            htmlFor="pf-email"
          >
            <Input
              id="pf-email"
              type="email"
              value={form.email}
              disabled
              readOnly
              className="cursor-not-allowed"
            />
          </Field>

          <Field
            label="Phone number"
            error={errors.phoneNo}
            hint="Required before you can post an ad"
            htmlFor="pf-phone"
          >
            <Input
              id="pf-phone"
              type="tel"
              inputMode="numeric"
              value={form.phoneNo}
              onChange={set("phoneNo")}
              placeholder="Your phone number"
              invalid={Boolean(errors.phoneNo)}
            />
          </Field>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="State" htmlFor="pf-state">
            <Select
              id="pf-state"
              value={form.state}
              onChange={(e) => {
                setForm((f) => ({
                  ...f,
                  state: e.target.value,
                  city: "",
                }));
              }}
              options={states.map((s) => ({ value: s.name, label: s.name }))}
              placeholder="Select state"
            />
          </Field>

          <Field label="City" htmlFor="pf-city">
            <Select
              id="pf-city"
              value={form.city}
              onChange={set("city")}
              options={cities.map((c) => ({ value: c, label: c }))}
              placeholder={form.state ? "Select city" : "Select state first"}
              disabled={!form.state}
            />
          </Field>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Zip code" htmlFor="pf-zip">
            <Input
              id="pf-zip"
              inputMode="numeric"
              value={form.zipCode}
              onChange={set("zipCode")}
              placeholder="110001"
            />
          </Field>

          <Field label="Address" htmlFor="pf-address">
            <Input
              id="pf-address"
              value={form.address}
              onChange={set("address")}
              placeholder="Your area"
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] text-ink-500">
            Your changes are saved to your account immediately.
          </p>
          <button
            type="submit"
            disabled={loading}
            className={buttonClasses("primary", "lg", "w-full shrink-0 sm:w-auto")}
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {loading ? "Updating profile…" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
